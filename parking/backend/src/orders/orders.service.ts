import {
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { PspService } from '../psp/psp.service.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { ZonesService } from '../zones/zones.service.js';
import { CreateOrderDto } from './dto/create-order.dto.js';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly psp: PspService,
    private readonly sessions: SessionsService,
    private readonly zones: ZonesService,
  ) {}

  // Korisnik klikne "Plati": napravi nalog i traži od PSP-a link za plaćanje
  async create(userId: string, dto: CreateOrderDto) {
    // Dupli klik → isti idempotencyKey → vrati postojeći nalog
    const existing = await this.prisma.parkingOrder.findUnique({
      where: { idempotencyKey: dto.idempotencyKey },
    });
    if (existing) {
      if (existing.userId !== userId) throw new ForbiddenException();
      return { orderId: existing.id, checkoutUrl: existing.checkoutUrl };
    }

    const vehicle = await this.prisma.vehicle.findFirst({
      where: { id: dto.vehicleId, userId, deletedAt: null },
    });
    if (!vehicle) {
      throw new NotFoundException('Vozilo ne postoji');
    }

    // Cena iz cenovnika zone (proverava i pravila trajanja i radno vreme)
    const quote = await this.zones.quote(dto.zoneId, dto.durationMin);

    const order = await this.prisma.parkingOrder.create({
      data: {
        merchantOrderId: `PRK-${randomBytes(8).toString('hex').toUpperCase()}`,
        idempotencyKey: dto.idempotencyKey,
        userId,
        vehicleId: vehicle.id,
        zoneId: dto.zoneId,
        durationMin: dto.durationMin,
        amount: quote.amount,
        currency: quote.currency,
      },
    });

    try {
      const transaction = await this.psp.createTransaction({
        merchantOrderId: order.merchantOrderId,
        createdAt: order.createdAt,
        amount: order.amount.toFixed(2),
        currency: order.currency,
      });
      await this.prisma.parkingOrder.update({
        where: { id: order.id },
        data: {
          pspTransactionId: transaction.pspTransactionId,
          checkoutUrl: transaction.checkoutUrl,
        },
      });
      return { orderId: order.id, checkoutUrl: transaction.checkoutUrl };
    } catch (error) {
      await this.prisma.parkingOrder.update({
        where: { id: order.id },
        data: { status: 'FAILED' },
      });
      throw error;
    }
  }

  async findOne(userId: string, id: string) {
    const order = await this.prisma.parkingOrder.findFirst({
      where: { id, userId },
      include: { session: true },
    });
    if (!order) {
      throw new NotFoundException('Nalog ne postoji');
    }
    return { ...order, amount: order.amount.toFixed(2) };
  }

  // Proveri kod PSP-a pravi status i primeni ga. Poziva se iz webhook-a
  // i iz periodične provere – zato mora biti idempotentno.
  async syncWithPsp(pspTransactionId: string) {
    const order = await this.prisma.parkingOrder.findUnique({
      where: { pspTransactionId },
    });
    if (!order || order.status !== 'PAYMENT_PENDING') return;

    const transaction = await this.psp.getTransaction(pspTransactionId);

    // Zaštita: iznos i nalog moraju se poklapati sa onim što smo poslali
    if (
      transaction.merchantOrderId !== order.merchantOrderId ||
      transaction.amount !== order.amount.toFixed(2) ||
      transaction.currency !== order.currency
    ) {
      this.logger.error(`Neslaganje podataka za nalog ${order.id}`);
      return;
    }

    if (transaction.status === 'SUCCESS') {
      await this.sessions.activate(order.id);
    } else if (
      ['FAILED', 'ERROR', 'CANCELLED', 'EXPIRED'].includes(transaction.status)
    ) {
      // Plaćanje nije uspelo → sesija se NE aktivira
      await this.prisma.parkingOrder.updateMany({
        where: { id: order.id, status: 'PAYMENT_PENDING' },
        data: { status: 'FAILED' },
      });
    }
    // CREATED / PENDING → još se čeka
  }
}