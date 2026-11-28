import { Module } from '@nestjs/common';
import { PaymentRequestsController } from './payment-requests.controller.js';
import { PaymentRequestsService } from './payment-requests.service.js';

@Module({
  controllers: [PaymentRequestsController],
  providers: [PaymentRequestsService]
})
export class PaymentRequestsModule {}
