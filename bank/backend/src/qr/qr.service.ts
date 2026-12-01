import {
  BadRequestException,
  ConflictException,
  GoneException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { parseIpsPayload } from '../ips/ips-qr.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PspNotifierService } from './psp-notifier.service.js';

@Injectable()
export class QrService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pspNotifier: PspNotifierService,
  ) {}

  // Pronađi aktivan zahtev za plaćanje kome pripada skenirani QR kod
  private async findOpenRequest(payload: string) {
    const parsed = parseIpsPayload(payload);
    if (!parsed.ok) {
      throw new BadRequestException(parsed.errors.join('; '));
    }

    const request = await this.prisma.paymentRequest.findFirst({
      where: { qrPayload: payload, method: 'QR' },
      include: { merchant: true },
    });
    if (!request) {
      throw new NotFoundException('QR kod ne pripada nijednom plaćanju');
    }
    if (request.status !== 'CREATED') {
      throw new ConflictException('Ovaj QR kod je već iskorišćen');
    }
    if (request.expiresAt < new Date()) {
      await this.prisma.paymentRequest.update({
        where: { id: request.id },
        data: { status: 'EXPIRED' },
      });
      throw new GoneException('QR kod je istekao');
    }
    return { request, parsed: parsed.data };
  }

  // Korak 1 u aplikaciji: pokaži kupcu kome i koliko plaća
  async validate(payload: string) {
    const { request, parsed } = await this.findOpenRequest(payload);
    return {
      merchantName: parsed.name,
      account: parsed.account,
      amountRsd: parsed.amountRsd,
      purpose: parsed.purpose ?? null,
      expiresAt: request.expiresAt,
    };
  }

  // Korak 2: kupac je potvrdio → rezerviši sredstva sa njegovog računa
  async pay(customerId: string, payload: string) {
    const { request } = await this.findOpenRequest(payload);
    const amount = request.rsdAmount;
    if (!amount) {
      throw new BadRequestException('Zahtev nema iznos u dinarima');
    }

    const bankTx = await this.prisma.$transaction(async (tx) => {
      // "Zauzmi" zahtev: uspeva samo ako je još CREATED.
      // Dva istovremena plaćanja istog QR-a → samo jedno prolazi.
      const claimed = await tx.paymentRequest.updateMany({
        where: { id: request.id, status: 'CREATED' },
        data: { status: 'COMPLETED' },
      });
      if (claimed.count === 0) {
        throw new ConflictException('Ovaj QR kod je već iskorišćen');
      }

      const account = await tx.account.findFirst({
        where: { customerId, currency: 'RSD' },
      });
      if (!account) {
        throw new BadRequestException('Nemaš dinarski račun');
      }

      // Rezervacija u JEDNOJ naredbi: skida samo ako ima dovoljno.
      // Baza zaključava red, pa dve istovremene kupovine sa istog računa
      // ne mogu obe da prođu ako para ima za jednu (spec. slučaj 8).
      const debited = await tx.account.updateMany({
        where: { id: account.id, balance: { gte: amount } },
        data: {
          balance: { decrement: amount },
          reserved: { increment: amount },
        },
      });
      const reserved = debited.count === 1;

      return tx.bankTransaction.create({
        data: {
          globalTransactionId: `GTX-${randomBytes(10).toString('hex').toUpperCase()}`,
          paymentRequestId: request.id,
          payerAccountId: account.id,
          payeeAccountId: request.merchant.accountId,
          amount,
          status: reserved ? 'RESERVED' : 'DECLINED',
          declineReason: reserved ? null : 'Nedovoljno sredstava',
        },
      });
    });

    const status = bankTx.status === 'RESERVED' ? 'SUCCESS' : 'FAILED';

    // Javi PSP-u (posle commit-a, da PSP nikad ne čuje za nešto što nije upisano)
    await this.pspNotifier.notify({
      paymentId: request.paymentId,
      merchantId: request.merchant.merchantId,
      stan: request.stan,
      pspTimestamp: request.pspTimestamp,
      status,
      globalTransactionId: bankTx.globalTransactionId,
      acquirerTimestamp: bankTx.acquirerTimestamp,
    });

    return {
      status,
      message:
        status === 'SUCCESS' ? 'Plaćanje uspešno' : 'Nedovoljno sredstava',
      amountRsd: amount.toFixed(2),
      globalTransactionId: bankTx.globalTransactionId,
    };
  }
}