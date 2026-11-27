import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ClientsService } from './clients.service.js';
import { CreateClientUserDto } from './dto/create-client-user.dto.js';
import { CreateClientDto } from './dto/create-client.dto.js';
import { CreateMerchantDto } from './dto/create-merchant.dto.js';

// Administratorski portal – samo SUPER_ADMIN
@Controller('clients')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPER_ADMIN')
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Get()
  findAll() {
    return this.clientsService.findAll();
  }

  @Post()
  create(@Body() dto: CreateClientDto) {
    return this.clientsService.create(dto);
  }

  @Post(':id/merchants')
  createMerchant(
    @Param('id', ParseUUIDPipe) clientId: string,
    @Body() dto: CreateMerchantDto,
  ) {
    return this.clientsService.createMerchant(clientId, dto);
  }

  @Post(':id/users')
  createUser(
    @Param('id', ParseUUIDPipe) clientId: string,
    @Body() dto: CreateClientUserDto,
  ) {
    return this.clientsService.createUser(clientId, dto);
  }
}