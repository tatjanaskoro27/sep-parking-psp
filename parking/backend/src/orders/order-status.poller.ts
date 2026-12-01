import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrdersService } from './orders.service.js';

const EVERY_MS = 30_000;
const OLDER_THAN_MS = 30_000;

// Ako webhook od PSP-a ne stigne (PSP pao, mreža...), sami pitamo PSP
// za naloge koji predugo čekaju (spec. slučajevi 2, 3 i 5).
@Injectable()
export class OrderStatusPoller implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OrderStatusPoller.name);
  private timer?: NodeJS.Timeout;
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly orders: OrdersService,
  ) {}

  onModuleInit() {
    this.timer = setInterval(() => void this.tick(), EVERY_MS);
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  private async tick() {
    if (this.running) return;
    this.running = true;
    try {
      const waiting = await this.prisma.parkingOrder.findMany({
        where: {
          status: 'PAYMENT_PENDING',
          pspTransactionId: { not: null },
          createdAt: { lt: new Date(Date.now() - OLDER_THAN_MS) },
        },
        take: 50,
      });
      for (const order of waiting) {
        try {
          await this.orders.syncWithPsp(order.pspTransactionId!);
        } catch {
          this.logger.warn(`Provera naloga ${order.id} nije uspela – probaću ponovo`);
        }
      }
    } finally {
      this.running = false;
    }
  }
}