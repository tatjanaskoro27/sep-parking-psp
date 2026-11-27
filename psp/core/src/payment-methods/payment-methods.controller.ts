import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Put,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import {
  JwtAuthGuard,
  type PortalJwtUser,
} from '../auth/guards/jwt-auth.guard.js';
import { SetMethodDto } from './dto/set-method.dto.js';
import { PaymentMethodsService } from './payment-methods.service.js';

// Klijentski portal (i admin) – upravljanje načinima plaćanja
@Controller('payment-methods')
@UseGuards(JwtAuthGuard)
export class PaymentMethodsController {
  constructor(private readonly service: PaymentMethodsService) {}

  // GET /api/payment-methods → svi načini plaćanja
  @Get()
  findAll() {
    return this.service.findAll();
  }

  // GET /api/payment-methods/merchants → moji prodavci i njihove metode
  @Get('merchants')
  findMerchants(@CurrentUser() user: PortalJwtUser) {
    return this.service.findMerchants(user);
  }

  // PUT /api/payment-methods/merchants/:merchantId/QR  { "active": false }
  @Put('merchants/:merchantId/:code')
  setMethod(
    @CurrentUser() user: PortalJwtUser,
    @Param('merchantId', ParseUUIDPipe) merchantId: string,
    @Param('code') code: string,
    @Body() dto: SetMethodDto,
  ) {
    return this.service.setMethod(user, merchantId, code, dto.active);
  }
}