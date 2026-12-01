import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { PspWebhookDto } from './dto/psp-webhook.dto.js';
import { OrdersService } from './orders.service.js';

// PSP javlja da se status transakcije promenio (asinhrono).
// Ruta je javna, ali sadržaj poruke ne menja ništa sam po sebi:
// status uvek proveravamo direktno kod PSP-a.
@Controller('psp')
export class PspWebhookController {
  constructor(private readonly service: OrdersService) {}

  @Post('webhook')
  @HttpCode(200)
  async webhook(@Body() dto: PspWebhookDto) {
    await this.service.syncWithPsp(dto.pspTransactionId);
    return { ok: true };
  }
}