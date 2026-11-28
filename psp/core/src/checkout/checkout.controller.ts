import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { CheckoutService } from './checkout.service.js';
import { PayDto } from './dto/pay.dto.js';

// Javne rute za KUPCA (bez prijave). Pristup štiti nasumičan token u linku.
@Controller('checkout')
export class CheckoutController {
  constructor(private readonly service: CheckoutService) {}

  @Get(':token')
  get(@Param('token') token: string) {
    return this.service.get(token);
  }

  @Post(':token/pay')
  @HttpCode(200)
  pay(@Param('token') token: string, @Body() dto: PayDto) {
    return this.service.pay(token, dto.method);
  }
}