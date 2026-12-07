import { Body, Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { LoginDto, RecoveryQuestionDto, RegisterDto, ResetPasswordDto } from './auth.dto';
import { AuthGuard, CurrentUser, OptionalAuthGuard } from './auth.guard';
import { AuthService, publicUser, UserRow } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @UseGuards(OptionalAuthGuard)
  register(@Body() dto: RegisterDto, @CurrentUser() current: UserRow | null) {
    return this.auth.register(dto, current);
  }

  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @UseGuards(OptionalAuthGuard)
  login(@Body() dto: LoginDto, @CurrentUser() current: UserRow | null) {
    return this.auth.login(dto, current);
  }

  @Post('recovery/question')
  @HttpCode(200)
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  recoveryQuestion(@Body() dto: RecoveryQuestionDto) {
    return this.auth.recoveryQuestion(dto.email);
  }

  @Post('recovery/reset')
  @HttpCode(200)
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.auth.resetPassword(dto);
  }

  @Get('me')
  @UseGuards(AuthGuard)
  me(@CurrentUser() user: UserRow) {
    return { user: publicUser(user) };
  }
}
