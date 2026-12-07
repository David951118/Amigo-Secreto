import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
/** Texto opcional: recorta y trata el vacío como ausente. */
const optional = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || undefined : (value ?? undefined);

export class RoomDto {
  @Transform(trim)
  @IsString()
  @Length(3, 80, { message: 'El nombre de la sala debe tener entre 3 y 80 letras' })
  name: string;

  @Transform(optional)
  @IsOptional()
  @IsString()
  @MaxLength(500)
  message?: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Elige la fecha del encuentro' })
  eventDate: string;

  @Transform(optional)
  @IsOptional()
  @Matches(/^\d{2}:\d{2}$/, { message: 'La hora no es válida' })
  eventTime?: string;

  @Transform(optional)
  @IsOptional()
  @IsString()
  @MaxLength(160)
  place?: string;

  @IsInt({ message: 'El valor mínimo del regalo no es válido' })
  @Min(0)
  @Max(100_000_000)
  budgetMin: number;

  @IsInt({ message: 'El valor máximo del regalo no es válido' })
  @Min(0)
  @Max(100_000_000)
  budgetMax: number;

  @IsInt()
  @Min(1)
  @Max(5)
  maxOptions: number;

  @Transform(optional)
  @IsOptional()
  @Matches(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/, { message: 'La fecha límite no es válida' })
  joinDeadline?: string;

  @Transform(optional)
  @IsOptional()
  @Matches(/^[0-9]{2}:[0-9]{2}$/, { message: 'La hora límite no es válida' })
  joinDeadlineTime?: string;

  @IsOptional()
  @IsBoolean()
  ownerParticipates?: boolean;
}

export class JoinDto {
  @Transform(trim)
  @IsString()
  @Length(1, 40, { message: 'Escribe tu nombre' })
  firstName: string;

  @Transform(trim)
  @IsString()
  @Length(1, 40, { message: 'Escribe tu apellido' })
  lastName: string;
}

export class WishDto {
  @Transform(trim)
  @IsString()
  @Length(1, 120, { message: 'Cada opción de regalo debe tener entre 1 y 120 letras' })
  text: string;

  @Transform(optional)
  @IsOptional()
  @IsString()
  @MaxLength(200)
  note?: string;
}

export class ParticipationDto {
  @IsArray()
  @ArrayMaxSize(5)
  @ValidateNested({ each: true })
  @Type(() => WishDto)
  wishes: WishDto[];

  @Transform(optional)
  @IsOptional()
  @IsString()
  @MaxLength(400)
  observations?: string;

  @IsBoolean()
  ready: boolean;
}
