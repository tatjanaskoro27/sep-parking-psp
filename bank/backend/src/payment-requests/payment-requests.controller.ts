import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { PspKeyGuard } from '../auth/psp-key.guard.js';
import { CreatePaymentRequestDto } from './dto/create-payment-request.dto.js';
import { PaymentRequestsService } from './payment-requests.service.js';

@Controller('payment-requests')
export class PaymentRequestsController {
  constructor(private readonly service: PaymentRequestsService) {}

  // Poziva PSP (zaštićeno ključem)
  @Post()
  @UseGuards(PspKeyGuard)
  create(@Body() dto: CreatePaymentRequestDto) {
    return this.service.create(dto);
  }

  // PSP proverava konačan status plaćanja (zaštićeno ključem)
  @Get('status/:paymentId')
  @UseGuards(PspKeyGuard)
  status(@Param('paymentId') paymentId: string) {
    return this.service.status(paymentId);
  }

  // Poziva stranica banke koju kupac otvori (javno, štiti ga nasumičan token)
  @Get(':urlToken')
  findByToken(@Param('urlToken') urlToken: string) {
    return this.service.findByToken(urlToken);
  }
}