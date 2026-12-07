import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser, OptionalAuthGuard } from '../auth/auth.guard';
import { UserRow } from '../auth/auth.service';
import { JoinDto, ParticipationDto, RoomDto } from './rooms.dto';
import { RoomsService } from './rooms.service';

@Controller('rooms')
export class RoomsController {
  constructor(private readonly rooms: RoomsService) {}

  @Post()
  @UseGuards(AuthGuard)
  create(@Body() dto: RoomDto, @CurrentUser() user: UserRow) {
    return this.rooms.create(dto, user);
  }

  @Get('mine')
  @UseGuards(AuthGuard)
  mine(@CurrentUser() user: UserRow) {
    return this.rooms.mine(user);
  }

  @Get(':code')
  @UseGuards(OptionalAuthGuard)
  view(@Param('code') code: string, @CurrentUser() user: UserRow | null) {
    return this.rooms.view(code, user);
  }

  @Put(':code')
  @UseGuards(AuthGuard)
  update(@Param('code') code: string, @Body() dto: RoomDto, @CurrentUser() user: UserRow) {
    return this.rooms.update(code, dto, user);
  }

  @Delete(':code')
  @UseGuards(AuthGuard)
  remove(@Param('code') code: string, @CurrentUser() user: UserRow) {
    return this.rooms.remove(code, user);
  }

  @Post(':code/draw')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  draw(@Param('code') code: string, @CurrentUser() user: UserRow) {
    return this.rooms.draw(code, user);
  }

  @Delete(':code/participants/:id')
  @UseGuards(AuthGuard)
  kick(@Param('code') code: string, @Param('id') id: string, @CurrentUser() user: UserRow) {
    return this.rooms.kick(code, id, user);
  }

  @Post(':code/join')
  @HttpCode(200)
  @UseGuards(OptionalAuthGuard)
  join(@Param('code') code: string, @Body() dto: JoinDto, @CurrentUser() user: UserRow | null) {
    return this.rooms.join(code, dto, user);
  }

  @Put(':code/me')
  @UseGuards(AuthGuard)
  save(@Param('code') code: string, @Body() dto: ParticipationDto, @CurrentUser() user: UserRow) {
    return this.rooms.saveParticipation(code, dto, user);
  }

  @Post(':code/me/reveal')
  @HttpCode(200)
  @UseGuards(AuthGuard)
  reveal(@Param('code') code: string, @CurrentUser() user: UserRow) {
    return this.rooms.markRevealed(code, user);
  }

  @Delete(':code/me')
  @UseGuards(AuthGuard)
  leave(@Param('code') code: string, @CurrentUser() user: UserRow) {
    return this.rooms.leave(code, user);
  }
}
