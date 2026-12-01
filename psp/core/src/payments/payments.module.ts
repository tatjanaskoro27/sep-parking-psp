import { Module } from '@nestjs/common';
import { PluginsModule } from '../plugins/plugins.module.js';
import { MerchantNotifierService } from './merchant-notifier.service.js';
import { PaymentStatusPoller } from './payment-status.poller.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';

@Module({
  imports: [PluginsModule],
  controllers: [PaymentsController],
  providers: [PaymentsService, MerchantNotifierService, PaymentStatusPoller],
})
export class PaymentsModule {}