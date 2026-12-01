import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { PaymentsService } from './payments.service.js';

const EVERY_MS = 15_000; // na koliko često proveravamo
const OLDER_THAN_MS = 20_000; // pokušaji stariji od ovoga

// "Mehanizam koji proverava konačan status transakcije" (zahtev za QR):
// periodično pita banku za sve pokušaje koji predugo čekaju rezultat.
@Injectable()
export class PaymentStatusPoller implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PaymentStatusPoller.name);
  private timer?: NodeJS.Timeout;
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly payments: PaymentsService,
  ) {}

  onModuleInit() {
    this.timer = setInterval(() => void this.tick(), EVERY_MS);
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  private async tick() {
    if (this.running) return; // prethodna provera još traje
    this.running = true;
    try {
      const waiting = await this.prisma.paymentAttempt.findMany({
        where: {
          status: 'PENDING',
          externalId: { not: null },
          createdAt: { lt: new Date(Date.now() - OLDER_THAN_MS) },
        },
        take: 50,
      });
      for (const attempt of waiting) {
        try {
          await this.payments.checkWithProvider(attempt.externalId!);
        } catch {
          this.logger.warn(`Provera ${attempt.externalId} nije uspela – probaću ponovo`);
        }
      }
    } finally {
      this.running = false;
    }
  }
}