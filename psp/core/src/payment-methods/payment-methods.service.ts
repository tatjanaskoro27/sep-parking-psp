import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { PortalJwtUser } from '../auth/guards/jwt-auth.guard.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class PaymentMethodsService {
  constructor(private readonly prisma: PrismaService) {}

  // Katalog svih načina plaćanja koje PSP podržava
  findAll() {
    return this.prisma.paymentMethod.findMany({
      where: { enabled: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  // Admin vidi sve prodavce, klijent samo svoje
  findMerchants(user: PortalJwtUser) {
    if (user.role !== 'SUPER_ADMIN' && !user.clientId) {
      throw new ForbiddenException('Korisnik nije vezan za klijenta');
    }

    return this.prisma.merchant.findMany({
      where:
        user.role === 'SUPER_ADMIN' ? {} : { clientId: user.clientId as string },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        merchantId: true,
        name: true,
        client: { select: { name: true } },
        methods: {
          select: {
            active: true,
            paymentMethod: { select: { code: true, name: true } },
          },
        },
      },
    });
  }

  async setMethod(
    user: PortalJwtUser,
    merchantId: string,
    code: string,
    active: boolean,
  ) {
    const merchant = await this.prisma.merchant.findUnique({
      where: { id: merchantId },
    });
    // Klijent ne sme da menja tuđe prodavce (PCI DSS 7 – najmanja prava)
    if (
      !merchant ||
      (user.role !== 'SUPER_ADMIN' && merchant.clientId !== user.clientId)
    ) {
      throw new NotFoundException('Prodavac ne postoji');
    }

    const method = await this.prisma.paymentMethod.findUnique({
      where: { code },
    });
    if (!method || !method.enabled) {
      throw new NotFoundException('Način plaćanja ne postoji');
    }

    // Serializable transakcija: ako dva zahteva istovremeno pokušaju da
    // isključe poslednje dve metode, jedan će pasti – nikad ne ostane 0.
    return this.prisma.$transaction(
      async (tx) => {
        if (!active) {
          const othersActive = await tx.merchantPaymentMethod.count({
            where: {
              merchantId,
              active: true,
              paymentMethodId: { not: method.id },
            },
          });
          if (othersActive === 0) {
            throw new ConflictException(
              'Mora ostati bar jedan aktivan način plaćanja',
            );
          }
        }

        return tx.merchantPaymentMethod.upsert({
          where: {
            merchantId_paymentMethodId: {
              merchantId,
              paymentMethodId: method.id,
            },
          },
          create: { merchantId, paymentMethodId: method.id, active },
          update: {
            active,
            activatedAt: active ? new Date() : undefined,
            deactivatedAt: active ? null : new Date(),
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }
}