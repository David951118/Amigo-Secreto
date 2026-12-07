import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthController } from './auth/auth.controller';
import { AuthGuard, OptionalAuthGuard } from './auth/auth.guard';
import { AuthService } from './auth/auth.service';
import { Db } from './db';
import { RoomsController } from './rooms/rooms.controller';
import { RoomsService } from './rooms/rooms.service';
import { ClientThrottlerGuard } from './throttler.guard';

function jwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Falta la variable de entorno JWT_SECRET');
  }
  return 'solo-para-desarrollo';
}

@Module({
  imports: [
    JwtModule.register({ secret: jwtSecret(), signOptions: { expiresIn: '120d' } }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 150 }]),
  ],
  controllers: [AuthController, RoomsController],
  providers: [
    Db,
    AuthService,
    RoomsService,
    AuthGuard,
    OptionalAuthGuard,
    { provide: APP_GUARD, useClass: ClientThrottlerGuard },
  ],
})
export class AppModule {}
