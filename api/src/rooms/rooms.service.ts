import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { randomInt, randomUUID } from 'crypto';
import { AuthService, UserRow } from '../auth/auth.service';
import { Db, now } from '../db';
import { drawChain } from './draw';
import { JoinDto, ParticipationDto, RoomDto } from './rooms.dto';

interface RoomRow {
  id: string;
  code: string;
  owner_id: string;
  name: string;
  message: string | null;
  event_date: string;
  event_time: string | null;
  place: string | null;
  budget_min: number;
  budget_max: number;
  max_options: number;
  status: 'open' | 'drawn';
  starter_id: string | null;
  drawn_at: string | null;
  join_deadline: string | null;
  join_deadline_time: string | null;
  created_at: string;
}

interface ParticipantRow {
  id: string;
  room_id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  observations: string | null;
  ready: number;
  gives_to: string | null;
  revealed_at: string | null;
  created_at: string;
}

const MAX_PARTICIPANTS = 100;
const MIN_PARTICIPANTS = 3;
// Sin letras ni números que se confundan al dictarlos (0/O, 1/I/L).
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** Cada cuánto se revisa si alguna sala llegó a su fecha límite. */
const AUTO_DRAW_EVERY_MS = 30_000;

/** Ahora (AAAA-MM-DDTHH:MM) en hora de Colombia (UTC-5, sin horario de verano). */
const nowLocal = () => new Date(Date.now() - 5 * 3_600_000).toISOString().slice(0, 16);

type Deadline = { join_deadline: string | null; join_deadline_time: string | null };

/** Momento límite de la sala; sin hora vale todo ese día. */
const deadlineAt = (room: Deadline) =>
  room.join_deadline ? `${room.join_deadline}T${room.join_deadline_time ?? '24:00'}` : null;

/** Cumplida la fecha límite nadie más entra y la sala se sortea sola. */
const joinClosed = (room: Deadline) => {
  const limit = deadlineAt(room);
  return !!limit && nowLocal() >= limit;
};

const fullName = (p: { first_name: string; last_name: string }) => `${p.first_name} ${p.last_name}`;

@Injectable()
export class RoomsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RoomsService.name);
  private timer?: NodeJS.Timeout;

  constructor(
    private readonly db: Db,
    private readonly auth: AuthService,
  ) {}

  onModuleInit() {
    this.autoDrawDue();
    this.timer = setInterval(() => this.autoDrawDue(), AUTO_DRAW_EVERY_MS);
    this.timer.unref();
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  /** Sortea las salas abiertas cuya fecha límite ya se cumplió y tienen suficientes participantes. */
  private autoDrawDue() {
    try {
      const open = this.db.sql
        .prepare("SELECT * FROM rooms WHERE status = 'open' AND join_deadline IS NOT NULL")
        .all() as RoomRow[];
      for (const room of open) this.autoDraw(room);
    } catch (e) {
      this.logger.error(`Sorteo automático: ${(e as Error).message}`);
    }
  }

  /** Devuelve true si la sala quedó sorteada. Con menos del mínimo sigue abierta (y cerrada a nuevos). */
  private autoDraw(room: RoomRow): boolean {
    if (room.status !== 'open' || !joinClosed(room)) return false;
    if (this.participants(room.id).length < MIN_PARTICIPANTS) return false;
    try {
      this.runDraw(room);
      this.logger.log(`Sala ${room.code} sorteada automáticamente`);
      return true;
    } catch (e) {
      this.logger.error(`Sala ${room.code}: ${(e as Error).message}`);
      return false;
    }
  }

  // ---------- consultas ----------

  private room(code: string): RoomRow {
    const room = this.db.sql.prepare('SELECT * FROM rooms WHERE code = ?').get(code.toUpperCase()) as
      | RoomRow
      | undefined;
    if (!room) throw new NotFoundException('No encontramos esa sala. Revisa el enlace.');
    return room;
  }

  private ownedRoom(code: string, user: UserRow): RoomRow {
    const room = this.room(code);
    if (room.owner_id !== user.id) {
      throw new ForbiddenException('Solo quien creó la sala puede hacer esto');
    }
    return room;
  }

  private openRoom(room: RoomRow): RoomRow {
    if (room.status !== 'open') {
      throw new BadRequestException('El sorteo de esta sala ya se realizó');
    }
    return room;
  }

  private participants(roomId: string) {
    return this.db.sql
      .prepare('SELECT * FROM participants WHERE room_id = ? ORDER BY created_at')
      .all(roomId) as ParticipantRow[];
  }

  private wishes(participantId: string) {
    return this.db.sql
      .prepare('SELECT text, note FROM wishes WHERE participant_id = ? ORDER BY position')
      .all(participantId) as { text: string; note: string | null }[];
  }

  /** Lo que ve cada quien de una sala. El amigo secreto solo viaja a su dueño. */
  view(code: string, user: UserRow | null) {
    let room = this.room(code);
    // Por si alguien abre la sala justo antes de la siguiente revisión periódica.
    if (this.autoDraw(room)) room = this.room(code);
    const participants = this.participants(room.id);
    const owner = this.db.sql
      .prepare('SELECT first_name, last_name FROM users WHERE id = ?')
      .get(room.owner_id) as { first_name: string; last_name: string };
    const me = user ? participants.find((p) => p.user_id === user.id) : undefined;
    const drawn = room.status === 'drawn';
    const match = drawn && me ? participants.find((p) => p.id === me.gives_to) : undefined;
    const starter = drawn ? participants.find((p) => p.id === room.starter_id) : undefined;

    return {
      code: room.code,
      name: room.name,
      message: room.message,
      eventDate: room.event_date,
      eventTime: room.event_time,
      place: room.place,
      budgetMin: room.budget_min,
      budgetMax: room.budget_max,
      maxOptions: room.max_options,
      joinDeadline: room.join_deadline,
      joinDeadlineTime: room.join_deadline_time,
      joinClosed: room.status === 'open' && joinClosed(room),
      status: room.status,
      drawnAt: room.drawn_at,
      ownerName: fullName(owner),
      isOwner: !!user && user.id === room.owner_id,
      minParticipants: MIN_PARTICIPANTS,
      starterName: starter ? fullName(starter) : null,
      participants: participants.map((p) => ({
        id: p.id,
        name: fullName(p),
        ready: !!p.ready,
        isMe: p.id === me?.id,
        isOwner: p.user_id === room.owner_id,
        // Solo el organizador sabe quién ya abrió su amigo secreto (no a quién le tocó).
        seen: drawn && user?.id === room.owner_id ? !!p.revealed_at : null,
      })),
      me: me
        ? {
            id: me.id,
            firstName: me.first_name,
            lastName: me.last_name,
            observations: me.observations,
            ready: !!me.ready,
            wishes: this.wishes(me.id),
          }
        : null,
      match: match
        ? {
            name: fullName(match),
            observations: match.observations,
            wishes: this.wishes(match.id),
          }
        : null,
    };
  }

  /** Salas que el usuario creó o en las que juega. */
  mine(user: UserRow) {
    const rows = this.db.sql
      .prepare(
        `SELECT r.code, r.name, r.event_date, r.event_time, r.place, r.status,
                r.owner_id = @uid AS is_owner,
                EXISTS (SELECT 1 FROM participants p WHERE p.room_id = r.id AND p.user_id = @uid) AS is_participant,
                (SELECT COUNT(*) FROM participants p WHERE p.room_id = r.id) AS total
         FROM rooms r
         WHERE r.owner_id = @uid
            OR r.id IN (SELECT room_id FROM participants WHERE user_id = @uid)
         ORDER BY r.event_date DESC, r.created_at DESC`,
      )
      .all({ uid: user.id }) as Record<string, any>[];
    return rows.map((r) => ({
      code: r.code,
      name: r.name,
      eventDate: r.event_date,
      eventTime: r.event_time,
      place: r.place,
      status: r.status,
      isOwner: !!r.is_owner,
      isParticipant: !!r.is_participant,
      participants: r.total,
    }));
  }

  // ---------- acciones del organizador ----------

  private checkBudget(dto: RoomDto, open = true) {
    if (dto.budgetMax < dto.budgetMin) {
      throw new BadRequestException('El valor máximo del regalo no puede ser menor que el mínimo');
    }
    if (!dto.joinDeadline) {
      dto.joinDeadlineTime = undefined;
      return;
    }
    const limit = { join_deadline: dto.joinDeadline, join_deadline_time: dto.joinDeadlineTime ?? null };
    const afterEvent =
      dto.joinDeadline > dto.eventDate ||
      (dto.joinDeadline === dto.eventDate &&
        !!dto.joinDeadlineTime &&
        !!dto.eventTime &&
        dto.joinDeadlineTime > dto.eventTime);
    if (afterEvent) {
      throw new BadRequestException('La fecha límite del sorteo no puede ser después del encuentro');
    }
    if (open && joinClosed(limit)) {
      throw new BadRequestException('La fecha y hora límite del sorteo ya pasó: elige una futura o quítala');
    }
  }

  private newCode(): string {
    for (;;) {
      let code = '';
      for (let i = 0; i < 8; i++) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
      if (!this.db.sql.prepare('SELECT 1 FROM rooms WHERE code = ?').get(code)) return code;
    }
  }

  private addParticipant(roomId: string, userId: string, firstName: string, lastName: string) {
    this.db.sql
      .prepare(
        'INSERT INTO participants (id, room_id, user_id, first_name, last_name, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .run(randomUUID(), roomId, userId, firstName, lastName, now());
  }

  create(dto: RoomDto, user: UserRow) {
    if (!user.email) throw new ForbiddenException('Crea tu cuenta para poder abrir tus propias salas');
    this.checkBudget(dto);
    const id = randomUUID();
    const code = this.newCode();
    this.db.sql.transaction(() => {
      this.db.sql
        .prepare(
          `INSERT INTO rooms (id, code, owner_id, name, message, event_date, event_time, place,
                              budget_min, budget_max, max_options, join_deadline, join_deadline_time,
                              created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          id,
          code,
          user.id,
          dto.name,
          dto.message ?? null,
          dto.eventDate,
          dto.eventTime ?? null,
          dto.place ?? null,
          dto.budgetMin,
          dto.budgetMax,
          dto.maxOptions,
          dto.joinDeadline ?? null,
          dto.joinDeadlineTime ?? null,
          now(),
        );
      if (dto.ownerParticipates) this.addParticipant(id, user.id, user.first_name, user.last_name);
    })();
    return this.view(code, user);
  }

  update(code: string, dto: RoomDto, user: UserRow) {
    const room = this.ownedRoom(code, user);
    // Tras el sorteo se pueden corregir fecha, hora y lugar, pero no las reglas del juego.
    const drawn = room.status === 'drawn';
    this.checkBudget(dto, !drawn);
    this.db.sql
      .prepare(
        `UPDATE rooms SET name = ?, message = ?, event_date = ?, event_time = ?, place = ?,
                          budget_min = ?, budget_max = ?, max_options = ?, join_deadline = ?,
                          join_deadline_time = ?
         WHERE id = ?`,
      )
      .run(
        dto.name,
        dto.message ?? null,
        dto.eventDate,
        dto.eventTime ?? null,
        dto.place ?? null,
        drawn ? room.budget_min : dto.budgetMin,
        drawn ? room.budget_max : dto.budgetMax,
        drawn ? room.max_options : dto.maxOptions,
        drawn ? room.join_deadline : (dto.joinDeadline ?? null),
        drawn ? room.join_deadline_time : (dto.joinDeadlineTime ?? null),
        room.id,
      );
    return this.view(code, user);
  }

  remove(code: string, user: UserRow) {
    const room = this.ownedRoom(code, user);
    this.db.sql.prepare('DELETE FROM rooms WHERE id = ?').run(room.id);
    return { ok: true };
  }

  kick(code: string, participantId: string, user: UserRow) {
    const room = this.openRoom(this.ownedRoom(code, user));
    this.db.sql
      .prepare('DELETE FROM participants WHERE id = ? AND room_id = ?')
      .run(participantId, room.id);
    return this.view(code, user);
  }

  draw(code: string, user: UserRow) {
    const room = this.openRoom(this.ownedRoom(code, user));
    this.runDraw(room);
    return this.view(code, user);
  }

  /** Reparte los amigos secretos de una sala abierta (lo llama el organizador o la fecha límite). */
  private runDraw(room: RoomRow) {
    const ids = this.participants(room.id).map((p) => p.id);
    if (ids.length < MIN_PARTICIPANTS) {
      throw new BadRequestException(
        `Se necesitan al menos ${MIN_PARTICIPANTS} participantes para hacer el sorteo`,
      );
    }
    const { order, givesTo } = drawChain(ids);
    this.db.sql.transaction(() => {
      const assign = this.db.sql.prepare('UPDATE participants SET gives_to = ? WHERE id = ?');
      for (const [giver, receiver] of givesTo) assign.run(receiver, giver);
      const done = this.db.sql
        .prepare(
          "UPDATE rooms SET status = 'drawn', starter_id = ?, drawn_at = ? WHERE id = ? AND status = 'open'",
        )
        .run(order[0], now(), room.id);
      if (done.changes !== 1) throw new BadRequestException('El sorteo de esta sala ya se realizó');
    })();
  }

  // ---------- acciones de los participantes ----------

  join(code: string, dto: JoinDto, current: UserRow | null) {
    const room = this.openRoom(this.room(code));
    const participants = this.participants(room.id);
    if (current && participants.some((p) => p.user_id === current.id)) {
      return { room: this.view(code, current) };
    }
    if (joinClosed(room)) {
      throw new BadRequestException('Las inscripciones de esta sala ya cerraron');
    }
    if (participants.length >= MAX_PARTICIPANTS) {
      throw new BadRequestException('Esta sala ya está llena');
    }
    // Quien llega por el enlace sin cuenta queda como invitado: su sesión vive en el dispositivo
    // y puede convertirla en cuenta cuando quiera.
    const user = current ?? this.auth.createGuest(dto.firstName, dto.lastName);
    this.addParticipant(room.id, user.id, dto.firstName, dto.lastName);
    return {
      ...(current ? {} : this.auth.session(user)),
      room: this.view(code, user),
    };
  }

  private myParticipation(room: RoomRow, user: UserRow): ParticipantRow {
    const me = this.db.sql
      .prepare('SELECT * FROM participants WHERE room_id = ? AND user_id = ?')
      .get(room.id, user.id) as ParticipantRow | undefined;
    if (!me) throw new ForbiddenException('No estás participando en esta sala');
    return me;
  }

  saveParticipation(code: string, dto: ParticipationDto, user: UserRow) {
    const room = this.openRoom(this.room(code));
    const me = this.myParticipation(room, user);
    if (dto.wishes.length > room.max_options) {
      throw new BadRequestException(`Esta sala permite máximo ${room.max_options} opciones de regalo`);
    }
    if (dto.ready && dto.wishes.length === 0) {
      throw new BadRequestException('Escribe al menos una opción de regalo');
    }
    this.db.sql.transaction(() => {
      this.db.sql.prepare('DELETE FROM wishes WHERE participant_id = ?').run(me.id);
      const insert = this.db.sql.prepare(
        'INSERT INTO wishes (id, participant_id, position, text, note) VALUES (?, ?, ?, ?, ?)',
      );
      dto.wishes.forEach((w, i) => insert.run(randomUUID(), me.id, i, w.text, w.note ?? null));
      this.db.sql
        .prepare('UPDATE participants SET observations = ?, ready = ? WHERE id = ?')
        .run(dto.observations ?? null, dto.ready ? 1 : 0, me.id);
    })();
    return this.view(code, user);
  }

  /** El participante abrió su amigo secreto: queda registrado para que el organizador lo vea. */
  markRevealed(code: string, user: UserRow) {
    const room = this.room(code);
    if (room.status !== 'drawn') throw new BadRequestException('El sorteo aún no se ha hecho');
    const me = this.myParticipation(room, user);
    this.db.sql
      .prepare('UPDATE participants SET revealed_at = ? WHERE id = ? AND revealed_at IS NULL')
      .run(now(), me.id);
    return { ok: true };
  }

  leave(code: string, user: UserRow) {
    const room = this.openRoom(this.room(code));
    const me = this.myParticipation(room, user);
    this.db.sql.prepare('DELETE FROM participants WHERE id = ?').run(me.id);
    return this.view(code, user);
  }
}
