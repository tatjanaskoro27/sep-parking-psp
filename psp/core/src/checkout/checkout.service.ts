import {
  BadRequestException,
  ConflictException,
  GoneException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomInt } from 'node:crypto';
import {
  PAYMENT_PLUGINS,
  type PaymentPlugin,
} from '../plugins/payment-plugin.interface.js';
import { PrismaService } from '../prisma/prisma.service.js';

// Oblik podataka koji nam treba iz baze (pomaže TypeScript-u)
interface CheckoutTransaction {
  id: string;
  status: string;
  expiresAt: Date;
  amount: { toFixed(digits: number): string };
  currency: string;
  merchant: {
    name: string;
    bankMerchantId: string | null;
    methods: { paymentMethod: { id: string; code: string; name: string } }[];
  };
}

@Injectable()
export class CheckoutService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(PAYMENT_PLUGINS) private readonly plugins: PaymentPlugin[],
  ) {}

  // Transakcija + aktivni načini plaćanja prodavca
  private async findByToken(token: string): Promise<CheckoutTransaction> {
    const transaction = await this.prisma.transaction.findUnique({
      where: { checkoutToken: token },
      include: {
        merchant: {
          select: {
            name: true,
            bankMerchantId: true,
            methods: {
              where: { active: true, paymentMethod: { enabled: true } },
              select: {
                paymentMethod: { select: { id: true, code: true, name: true } },
              },
            },
          },
        },
      },
    });
    if (!transaction) {
      throw new NotFoundException('Plaćanje ne postoji');
    }

    // Isteklo vreme, a kupac nije ni počeo da plaća → EXPIRED
    if (transaction.status === 'CREATED' && transaction.expiresAt < new Date()) {
      await this.prisma.transaction.update({
        where: { id: transaction.id },
        data: { status: 'EXPIRED', finalizedAt: new Date() },
      });
      transaction.status = 'EXPIRED';
    }
    return transaction;
  }

  // Šta kupac vidi na checkout stranici (iznos je SAMO za prikaz)
  async get(token: string) {
    const t = await this.findByToken(token);
    return {
      merchantName: t.merchant.name,
      amount: t.amount.toFixed(2),
      currency: t.currency,
      status: t.status,
      expiresAt: t.expiresAt,
      methods: t.merchant.methods.map((m) => ({
        code: m.paymentMethod.code,
        name: m.paymentMethod.name,
      })),
    };
  }

  // Kupac je izabrao način plaćanja
  async pay(token: string, methodCode: string) {
    const t = await this.findByToken(token);

    if (t.status === 'EXPIRED') {
      throw new GoneException('Vreme za plaćanje je isteklo');
    }
    if (t.status !== 'CREATED' && t.status !== 'PENDING') {
      throw new ConflictException('Ova transakcija je već završena');
    }

    const method = t.merchant.methods.find(
      (m) => m.paymentMethod.code === methodCode,
    )?.paymentMethod;
    if (!method) {
      throw new BadRequestException('Prodavac ne prima ovaj način plaćanja');
    }

    const plugin = this.plugins.find((p) => p.codes.includes(methodCode));
    if (!plugin) {
      throw new BadRequestException('Ovaj način plaćanja još nije podržan');
    }

    // STAN: 6 cifara; zajedno sa PSP_TIMESTAMP jedinstveno označava pokušaj
    const attempt = await this.prisma.paymentAttempt.create({
      data: {
        transactionId: t.id,
        paymentMethodId: method.id,
        stan: randomInt(0, 1_000_000).toString().padStart(6, '0'),
      },
    });

    try {
      const result = await plugin.initPayment({
        attemptId: attempt.id,
        method: methodCode,
        stan: attempt.stan,
        pspTimestamp: attempt.pspTimestamp,
        amount: t.amount.toFixed(2),
        currency: t.currency,
        bankMerchantId: t.merchant.bankMerchantId,
      });

      await this.prisma.paymentAttempt.update({
        where: { id: attempt.id },
        data: {
          status: 'PENDING',
          externalId: result.externalId,
          externalUrl: result.redirectUrl,
        },
      });
      await this.prisma.transaction.update({
        where: { id: t.id },
        data: { status: 'PENDING' },
      });

      return { redirectUrl: result.redirectUrl };
    } catch (error) {
      await this.prisma.paymentAttempt.update({
        where: { id: attempt.id },
        data: { status: 'ERROR' },
      });
      throw error;
    }
  }
}