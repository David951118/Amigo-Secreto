import { Transform } from 'class-transformer';
import { IsEmail, IsString, Length, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const email = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class RegisterDto {
  @Transform(trim)
  @IsString()
  @Length(1, 40, { message: 'Escribe tu nombre' })
  firstName: string;

  @Transform(trim)
  @IsString()
  @Length(1, 40, { message: 'Escribe tu apellido' })
  lastName: string;

  @Transform(email)
  @IsEmail({}, { message: 'Escribe un correo válido' })
  @MaxLength(120)
  email: string;

  @IsString()
  @Length(6, 72, { message: 'La contraseña debe tener al menos 6 caracteres' })
  password: string;

  @Transform(trim)
  @IsString()
  @Length(5, 120, { message: 'Elige una pregunta de seguridad' })
  securityQuestion: string;

  @Transform(trim)
  @IsString()
  @Length(2, 80, { message: 'Escribe la respuesta a tu pregunta de seguridad' })
  securityAnswer: string;
}

export class LoginDto {
  @Transform(email)
  @IsEmail({}, { message: 'Escribe un correo válido' })
  email: string;

  @IsString()
  @Length(1, 72, { message: 'Escribe tu contraseña' })
  password: string;
}

export class RecoveryQuestionDto {
  @Transform(email)
  @IsEmail({}, { message: 'Escribe un correo válido' })
  email: string;
}

export class ResetPasswordDto {
  @Transform(email)
  @IsEmail({}, { message: 'Escribe un correo válido' })
  email: string;

  @IsString()
  @Length(1, 80, { message: 'Escribe la respuesta a tu pregunta de seguridad' })
  answer: string;

  @IsString()
  @Length(6, 72, { message: 'La contraseña debe tener al menos 6 caracteres' })
  password: string;
}

export class ChangePasswordDto {
  @IsString()
  @Length(1, 72, { message: 'Escribe tu contraseña actual' })
  currentPassword: string;

  @IsString()
  @Length(6, 72, { message: 'La contraseña nueva debe tener al menos 6 caracteres' })
  newPassword: string;
}

export class ChangeSecurityDto {
  @IsString()
  @Length(1, 72, { message: 'Escribe tu contraseña actual' })
  currentPassword: string;

  @Transform(trim)
  @IsString()
  @Length(5, 120, { message: 'Elige una pregunta de seguridad' })
  securityQuestion: string;

  @Transform(trim)
  @IsString()
  @Length(2, 80, { message: 'Escribe la respuesta a tu pregunta de seguridad' })
  securityAnswer: string;
}
