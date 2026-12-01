import { Module } from '@nestjs/common';
import { PspNotifierService } from './psp-notifier.service.js';
import { QrController } from './qr.controller.js';
import { QrService } from './qr.service.js';

@Module({
  controllers: [QrController],
  providers: [QrService, PspNotifierService],
})
export class QrModule {}