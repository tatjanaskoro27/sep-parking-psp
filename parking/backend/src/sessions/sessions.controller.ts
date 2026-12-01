import { Controller, Get, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { JwtAuthGuard, type JwtUser } from '../auth/guards/jwt-auth.guard.js';
import { SessionsService } from './sessions.service.js';

@Controller('sessions')
@UseGuards(JwtAuthGuard)
export class SessionsController {
  constructor(private readonly service: SessionsService) {}

  @Get()
  findMine(@CurrentUser() user: JwtUser) {
    return this.service.findMine(user.sub);
  }
}