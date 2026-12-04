import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { CardService } from './card.service.js';
import { CardPayDto } from './dto/card-pay.dto.js';

// Forma za karticu na stranici banke (PAYMENT_URL).
// Javno – kupca štiti nasumičan token u adresi i jedan pokušaj po formi.
@Controller('card')
export class CardController {
  constructor(private readonly service: CardService) {}

  @Post('pay/:urlToken')
  @HttpCode(200)
  pay(@Param('urlToken') urlToken: string, @Body() dto: CardPayDto) {
    return this.service.pay(urlToken, dto);
  }
}