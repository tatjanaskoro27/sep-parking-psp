import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { PaymentRequestsModule } from './payment-requests/payment-requests.module.js';
import { CustomerAuthModule } from './customer-auth/customer-auth.module.js';
import { QrModule } from './qr/qr.module.js';

@Module({
  imports: [PrismaModule, PaymentRequestsModule, CustomerAuthModule, QrModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
