import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class SessionsService {
  constructor(private readonly prisma: PrismaService) {}

  // Aktivacija parking sesije posle USPEŠNOG plaćanja.
  // Idempotentno: ako stigne i webhook i naknadna provera, sesija nastaje samo jednom.
  async activate(orderId: string) {
    return this.prisma.$transaction(async (tx) => {
      // PAYMENT_PENDING → PAID samo jednom (uslovni UPDATE)
      const paid = await tx.parkingOrder.updateMany({
        where: { id: orderId, status: 'PAYMENT_PENDING' },
        data: { status: 'PAID', paidAt: new Date() },
      });
      if (paid.count === 0) return null; // već obrađeno

      const order = await tx.parkingOrder.findUniqueOrThrow({
        where: { id: orderId },
        include: { vehicle: true },
      });

      // Parking počinje u trenutku potvrde plaćanja
      const startAt = new Date();
      const endAt = new Date(startAt.getTime() + order.durationMin * 60 * 1000);

      return tx.parkingSession.create({
        data: {
          orderId: order.id,
          userId: order.userId,
          vehicleId: order.vehicleId,
          plate: order.vehicle.plate,
          zoneId: order.zoneId,
          startAt,
          endAt,
        },
      });
    });
  }

  // Sesije korisnika; status se računa iz vremena isteka
  async findMine(userId: string) {
    const sessions = await this.prisma.parkingSession.findMany({
      where: { userId },
      orderBy: { startAt: 'desc' },
    });
    const now = new Date();
    return sessions.map((s) => ({
      ...s,
      status: s.endAt > now ? 'ACTIVE' : 'EXPIRED',
    }));
  }
}