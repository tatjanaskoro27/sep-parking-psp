import { Module } from '@nestjs/common';
import { PspModule } from '../psp/psp.module.js';
import { SessionsModule } from '../sessions/sessions.module.js';
import { ZonesModule } from '../zones/zones.module.js';
import { OrderStatusPoller } from './order-status.poller.js';
import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';
import { PspWebhookController } from './psp-webhook.controller.js';

@Module({
  imports: [PspModule, SessionsModule, ZonesModule],
  controllers: [OrdersController, PspWebhookController],
  providers: [OrdersService, OrderStatusPoller],
})
export class OrdersModule {}