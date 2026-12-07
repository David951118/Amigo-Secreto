import {
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compare, hash } from 'bcryptjs';
import { randomUUID } from 'crypto';
import type { Request } from 'express';
import { Db, now } from '../db';
import {
  ChangePasswordDto,
  ChangeSecurityDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
} from './auth.dto';

export interface UserRow {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  password_hash: string | null;
  created_at: string;
  security_question: string | null;
  security_answer_hash: string | null;
  recovery_fails: number;
  recovery_locked_until: string | null;
}

const MAX_RECOVERY_FAILS = 5;
const RECOVERY_LOCK_MINUTES = 15;

/** "  Mi Perro  Tobías " y "mi perro tobias" cuentan como la misma respuesta. */
const normalizeAnswer = (answer: string) =>
  answer
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/\s+/g, ' ');

export const publicUser = (u: UserRow) => ({
  id: u.id,
  firstName: u.first_name,
  lastName: u.last_name,
  email: u.email,
  isGuest: !u.email,
  securityQuestion: u.security_question,
});

@Injectable()
export class AuthService {
  constructor(
    private readonly db: Db,
    private readonly jwt: JwtService,
  ) {}

  private findById(id: string) {
    return this.db.sql.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined;
  }

  session(user: UserRow) {
    return { token: this.jwt.sign({ sub: user.id }), user: publicUser(user) };
  }

  /** Usuario del token Bearer, o null si no hay token válido. */
  fromRequest(req: Request): UserRow | null {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) return null;
    try {
      const { sub } = this.jwt.verify<{ sub: string }>(header.slice(7));
      return this.findById(sub) ?? null;
    } catch {
      return null;
    }
  }

  createGuest(firstName: string, lastName: string): UserRow {
    const id = randomUUID();
    this.db.sql
      .prepare('INSERT INTO users (id, first_name, last_name, created_at) VALUES (?, ?, ?, ?)')
      .run(id, firstName, lastName, now());
    return this.findById(id)!;
  }

  /** Crea la cuenta. Si quien se registra venía como invitado, se convierte ese mismo usuario
   *  para que conserve las salas en las que ya participa. */
  async register(dto: RegisterDto, current: UserRow | null) {
    const exists = this.db.sql.prepare('SELECT 1 FROM users WHERE email = ?').get(dto.email);
    if (exists) throw new ConflictException('Ya existe una cuenta con ese correo');
    const passwordHash = await hash(dto.password, 10);
    const answerHash = await hash(normalizeAnswer(dto.securityAnswer), 10);

    let id: string;
    if (current && !current.email) {
      id = current.id;
      this.db.sql
        .prepare(
          `UPDATE users SET first_name = ?, last_name = ?, email = ?, password_hash = ?,
                            security_question = ?, security_answer_hash = ?
           WHERE id = ?`,
        )
        .run(dto.firstName, dto.lastName, dto.email, passwordHash, dto.securityQuestion, answerHash, id);
    } else {
      id = randomUUID();
      this.db.sql
        .prepare(
          `INSERT INTO users (id, first_name, last_name, email, password_hash,
                              security_question, security_answer_hash, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(id, dto.firstName, dto.lastName, dto.email, passwordHash, dto.securityQuestion, answerHash, now());
    }
    return this.session(this.findById(id)!);
  }

  async login(dto: LoginDto, current: UserRow | null) {
    const user = this.db.sql.prepare('SELECT * FROM users WHERE email = ?').get(dto.email) as
      | UserRow
      | undefined;
    const ok = user?.password_hash ? await compare(dto.password, user.password_hash) : false;
    if (!user || !ok) throw new UnauthorizedException('Correo o contraseña incorrectos');

    if (current && !current.email && current.id !== user.id) this.mergeGuest(current.id, user.id);
    return this.session(user);
  }

  private async requirePassword(user: UserRow, password: string) {
    const ok = user.password_hash ? await compare(password, user.password_hash) : false;
    if (!ok) throw new ForbiddenException('La contraseña actual no es correcta');
  }

  async changePassword(user: UserRow, dto: ChangePasswordDto) {
    await this.requirePassword(user, dto.currentPassword);
    this.db.sql
      .prepare('UPDATE users SET password_hash = ? WHERE id = ?')
      .run(await hash(dto.newPassword, 10), user.id);
    return { user: publicUser(this.findById(user.id)!) };
  }

  async changeSecurity(user: UserRow, dto: ChangeSecurityDto) {
    await this.requirePassword(user, dto.currentPassword);
    this.db.sql
      .prepare(
        `UPDATE users SET security_question = ?, security_answer_hash = ?,
                          recovery_fails = 0, recovery_locked_until = NULL
         WHERE id = ?`,
      )
      .run(dto.securityQuestion, await hash(normalizeAnswer(dto.securityAnswer), 10), user.id);
    return { user: publicUser(this.findById(user.id)!) };
  }

  private recoverable(email: string): UserRow {
    const user = this.db.sql.prepare('SELECT * FROM users WHERE email = ?').get(email) as
      | UserRow
      | undefined;
    if (!user?.security_question || !user.security_answer_hash) {
      throw new NotFoundException('No encontramos una cuenta con ese correo');
    }
    return user;
  }

  recoveryQuestion(email: string) {
    return { question: this.recoverable(email).security_question };
  }

  /** Cambia la contraseña si la respuesta de seguridad es correcta. Tras varios fallos seguidos
   *  la recuperación de esa cuenta se bloquea un rato, para que no se pueda adivinar a la fuerza. */
  async resetPassword(dto: ResetPasswordDto) {
    const user = this.recoverable(dto.email);
    if (user.recovery_locked_until && user.recovery_locked_until > now()) {
      throw new HttpException(
        `Demasiados intentos. Vuelve a intentarlo en ${RECOVERY_LOCK_MINUTES} minutos.`,
        423,
      );
    }
    const ok = await compare(normalizeAnswer(dto.answer), user.security_answer_hash!);
    if (!ok) {
      const fails = user.recovery_fails + 1;
      const locked = fails >= MAX_RECOVERY_FAILS;
      this.db.sql
        .prepare('UPDATE users SET recovery_fails = ?, recovery_locked_until = ? WHERE id = ?')
        .run(
          locked ? 0 : fails,
          locked ? new Date(Date.now() + RECOVERY_LOCK_MINUTES * 60_000).toISOString() : null,
          user.id,
        );
      throw new UnauthorizedException('La respuesta no es correcta');
    }
    this.db.sql
      .prepare(
        'UPDATE users SET password_hash = ?, recovery_fails = 0, recovery_locked_until = NULL WHERE id = ?',
      )
      .run(await hash(dto.password, 10), user.id);
    return this.session(this.findById(user.id)!);
  }

  /** Pasa a la cuenta las participaciones hechas como invitado en este dispositivo. */
  private mergeGuest(guestId: string, userId: string) {
    this.db.sql.transaction(() => {
      this.db.sql
        .prepare(
          `UPDATE participants SET user_id = ?
           WHERE user_id = ?
             AND room_id NOT IN (SELECT room_id FROM participants WHERE user_id = ?)`,
        )
        .run(userId, guestId, userId);
      const left = this.db.sql
        .prepare('SELECT COUNT(*) AS n FROM participants WHERE user_id = ?')
        .get(guestId) as { n: number };
      if (left.n === 0) this.db.sql.prepare('DELETE FROM users WHERE id = ?').run(guestId);
    })();
  }
}
