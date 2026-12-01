import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ClientsModule } from './clients/clients.module.js';
import { PaymentMethodsModule } from './payment-methods/payment-methods.module.js';
import { TransactionsModule } from './transactions/transactions.module.js';
import { CheckoutModule } from './checkout/checkout.module.js';
import { PaymentsModule } from './payments/payments.module.js';

@Module({
  imports: [PrismaModule, AuthModule, ClientsModule, PaymentMethodsModule, TransactionsModule, CheckoutModule, PaymentsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
