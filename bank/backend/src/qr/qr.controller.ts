import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { CurrentCustomer } from '../auth/current-customer.decorator.js';
import {
  CustomerJwtGuard,
  type CustomerJwt,
} from '../auth/customer-jwt.guard.js';
import { QrPayloadDto } from './dto/qr-payload.dto.js';
import { QrService } from './qr.service.js';

// Mobilna aplikacija: skeniraj → proveri → plati
@Controller('qr')
@UseGuards(CustomerJwtGuard)
export class QrController {
  constructor(private readonly service: QrService) {}

  @Post('validate')
  @HttpCode(200)
  validate(@Body() dto: QrPayloadDto) {
    return this.service.validate(dto.payload);
  }

  @Post('pay')
  @HttpCode(200)
  pay(@CurrentCustomer() customer: CustomerJwt, @Body() dto: QrPayloadDto) {
    return this.service.pay(customer.sub, dto.payload);
  }
}