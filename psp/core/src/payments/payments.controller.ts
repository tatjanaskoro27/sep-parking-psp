import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { BankKeyGuard } from '../auth/guards/bank-key.guard.js';
import { BankCallbackDto } from './dto/bank-callback.dto.js';
import { PaymentsService } from './payments.service.js';

@Controller()
export class PaymentsController {
  constructor(private readonly service: PaymentsService) {}

  // Banka javlja rezultat plaćanja (zaštićeno ključem banke)
  @Post('bank/callback')
  @UseGuards(BankKeyGuard)
  @HttpCode(200)
  bankCallback(@Body() dto: BankCallbackDto) {
    return this.service.finalize(dto.paymentId, {
      status: dto.status,
      globalTransactionId: dto.globalTransactionId,
      acquirerTimestamp: dto.acquirerTimestamp,
    });
  }

  // Kupac se vratio sa banke → status i kuda dalje (javno)
  @Get('payments/result/:paymentId')
  result(@Param('paymentId') paymentId: string) {
    return this.service.result(paymentId);
  }
}