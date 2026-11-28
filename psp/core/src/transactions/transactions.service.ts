import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import type { ApiMerchant } from '../auth/decorators/current-merchant.decorator.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateTransactionDto } from './dto/create-transaction.dto.js';

const CHECKOUT_MINUTES = 15; // koliko kupac ima vremena da plati

@Injectable()
export class TransactionsService {
  constructor(private readonly prisma: PrismaService) {}

  private checkoutUrl(token: string) {
    const base = process.env.CHECKOUT_BASE_URL ?? 'http://localhost:5174';
    return `${base}/checkout/${token}`;
  }

  async create(merchant: ApiMerchant, dto: CreateTransactionDto) {
    // Isti MERCHANT_ORDER_ID poslat dvaput (dupli klik, ponovljen zahtev)
    // → vraćamo ISTU transakciju umesto da pravimo novu (spec. slučaj 4)
    const existing = await this.prisma.transaction.findUnique({
      where: {
        merchantId_merchantOrderId: {
          merchantId: merchant.id,
          merchantOrderId: dto.merchantOrderId,
        },
      },
    });

    if (existing) {
      const sameRequest =
        existing.amount.equals(new Prisma.Decimal(dto.amount)) &&
        existing.currency === dto.currency;
      // Isti nalog sa DRUGIM iznosom = pokušaj promene iznosa → odbij (spec. slučaj 1)
      if (!sameRequest) {
        throw new ConflictException(
          'Nalog sa ovim MERCHANT_ORDER_ID već postoji sa drugim iznosom',
        );
      }
      return this.toResponse(existing);
    }

    const transaction = await this.prisma.transaction.create({
      data: {
        merchantId: merchant.id,
        merchantOrderId: dto.merchantOrderId,
        merchantTimestamp: new Date(dto.merchantTimestamp),
        amount: dto.amount,
        currency: dto.currency,
        checkoutToken: randomBytes(24).toString('base64url'),
        expiresAt: new Date(Date.now() + CHECKOUT_MINUTES * 60 * 1000),
      },
    });

    return this.toResponse(transaction);
  }

  // Prodavac proverava status (npr. kad ne stigne obaveštenje – spec. slučaj 5)
  async findOne(merchant: ApiMerchant, id: string) {
    const transaction = await this.prisma.transaction.findFirst({
      where: { id, merchantId: merchant.id },
    });
    if (!transaction) {
      throw new NotFoundException('Transakcija ne postoji');
    }
    return this.toResponse(transaction);
  }

  private toResponse(t: {
    id: string;
    merchantOrderId: string;
    amount: Prisma.Decimal;
    currency: string;
    status: string;
    checkoutToken: string;
    expiresAt: Date;
  }) {
    return {
      pspTransactionId: t.id,
      merchantOrderId: t.merchantOrderId,
      amount: t.amount.toFixed(2),
      currency: t.currency,
      status: t.status,
      checkoutUrl: this.checkoutUrl(t.checkoutToken),
      expiresAt: t.expiresAt,
    };
  }
}