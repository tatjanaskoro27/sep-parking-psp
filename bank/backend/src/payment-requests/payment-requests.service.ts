import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import QRCode from 'qrcode';
import { Prisma } from '../generated/prisma/client.js';
import { buildIpsPayload } from '../ips/ips-qr.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreatePaymentRequestDto } from './dto/create-payment-request.dto.js';

const FORM_MINUTES = 10; // forma/QR važi ograničeno vreme

@Injectable()
export class PaymentRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  private paymentUrl(urlToken: string) {
    const base = process.env.BANK_FRONTEND_URL ?? 'http://localhost:5175';
    return `${base}/pay/${urlToken}`;
  }

  // PSP traži PAYMENT_URL i PAYMENT_ID
  async create(dto: CreatePaymentRequestDto) {
    const merchant = await this.prisma.acquirerMerchant.findUnique({
      where: { merchantId: dto.merchantId },
      include: { account: true },
    });
    if (!merchant) {
      throw new NotFoundException('Banka ne poznaje ovog prodavca');
    }

    const pspTimestamp = new Date(dto.pspTimestamp);

    // Isti MERCHANT_ID + STAN + PSP_TIMESTAMP = isti zahtev → isti odgovor
    const existing = await this.prisma.paymentRequest.findUnique({
      where: {
        merchantId_stan_pspTimestamp: {
          merchantId: merchant.id,
          stan: dto.stan,
          pspTimestamp,
        },
      },
    });
    if (existing) {
      return {
        paymentId: existing.paymentId,
        paymentUrl: this.paymentUrl(existing.urlToken),
      };
    }

    // QR: IPS NBS podržava samo dinare → preračunaj po kursnoj listi banke
    let rsdAmount: string | null = null;
    let fxRate: string | null = null;
    let qrPayload: string | null = null;

    if (dto.method === 'QR') {
      const rate = await this.prisma.exchangeRate.findUnique({
        where: { currency: dto.currency },
      });
      if (!rate) {
        throw new BadRequestException(`Nema kursa za valutu ${dto.currency}`);
      }
      fxRate = rate.rateToRsd.toFixed(6);
      rsdAmount = new Prisma.Decimal(dto.amount).mul(rate.rateToRsd).toFixed(2);
      qrPayload = buildIpsPayload({
        account: merchant.account.accountNumber,
        name: merchant.name,
        amountRsd: rsdAmount,
        purpose: `Placanje ${merchant.name}`,
        reference: `00${dto.stan}`,
      });
    }

    const request = await this.prisma.paymentRequest.create({
      data: {
        paymentId: `PAY-${randomBytes(8).toString('hex').toUpperCase()}`,
        urlToken: randomBytes(24).toString('base64url'),
        merchantId: merchant.id,
        stan: dto.stan,
        pspTimestamp,
        amount: dto.amount,
        currency: dto.currency,
        method: dto.method,
        expiresAt: new Date(Date.now() + FORM_MINUTES * 60 * 1000),
        rsdAmount,
        fxRate,
        qrPayload,
      },
    });

    return {
      paymentId: request.paymentId,
      paymentUrl: this.paymentUrl(request.urlToken),
    };
  }

  // Šta vidi kupac na stranici banke (PAYMENT_URL)
  async findByToken(urlToken: string) {
    const request = await this.prisma.paymentRequest.findUnique({
      where: { urlToken },
      include: { merchant: { select: { name: true } } },
    });
    if (!request) {
      throw new NotFoundException('Zahtev za plaćanje ne postoji');
    }

    let status: string = request.status;
    if (status === 'CREATED' && request.expiresAt < new Date()) {
      await this.prisma.paymentRequest.update({
        where: { id: request.id },
        data: { status: 'EXPIRED' },
      });
      status = 'EXPIRED';
    }

    return {
      paymentId: request.paymentId,
      merchantName: request.merchant.name,
      amount: request.amount.toFixed(2),
      currency: request.currency,
      method: request.method,
      status,
      expiresAt: request.expiresAt,
      rsdAmount: request.rsdAmount?.toFixed(2) ?? null,
      qrPayload: request.qrPayload,
      // Slika QR koda, spremna za <img src=...>
      qrImage: request.qrPayload
        ? await QRCode.toDataURL(request.qrPayload, { width: 300 })
        : null,
    };
  }

  // PSP proverava konačan status (ako poruka od banke nije stigla)
  async status(paymentId: string) {
    const request = await this.prisma.paymentRequest.findUnique({
      where: { paymentId },
      include: { transaction: true },
    });
    if (!request) {
      throw new NotFoundException('Zahtev za plaćanje ne postoji');
    }

    let status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'EXPIRED' = 'PENDING';
    if (request.transaction) {
      status = request.transaction.status === 'RESERVED' ? 'SUCCESS' : 'FAILED';
    } else if (request.status === 'EXPIRED' || request.expiresAt < new Date()) {
      status = 'EXPIRED';
    }

    return {
      paymentId: request.paymentId,
      stan: request.stan,
      status,
      globalTransactionId: request.transaction?.globalTransactionId ?? null,
      acquirerTimestamp: request.transaction?.acquirerTimestamp ?? null,
    };
  }
}