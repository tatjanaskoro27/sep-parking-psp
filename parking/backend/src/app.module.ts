import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';
import { VehiclesModule } from './vehicles/vehicles.module.js';
import { ZonesModule } from './zones/zones.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { SessionsModule } from './sessions/sessions.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { PspModule } from './psp/psp.module.js';
import { AuditModule } from './audit/audit.module.js';

@Module({
  imports: [PrismaModule, AuthModule, UsersModule, VehiclesModule, ZonesModule, OrdersModule, SessionsModule, NotificationsModule, PspModule, AuditModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
