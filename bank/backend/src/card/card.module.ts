import { Module } from '@nestjs/common';
import { PspNotifierService } from '../qr/psp-notifier.service.js';
import { CardController } from './card.controller.js';
import { CardService } from './card.service.js';

@Module({
  controllers: [CardController],
  providers: [CardService, PspNotifierService],
})
export class CardModule {}