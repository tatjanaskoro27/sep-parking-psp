import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  PAYMENT_PLUGINS,
  type PaymentPlugin,
} from '../plugins/payment-plugin.interface.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { MerchantNotifierService } from './merchant-notifier.service.js';

export interface FinalResult {
  status: 'SUCCESS' | 'FAILED' | 'EXPIRED';
  globalTransactionId: string | null;
  acquirerTimestamp: string | Date | null;
}

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifier: MerchantNotifierService,
    @Inject(PAYMENT_PLUGINS) private readonly plugins: PaymentPlugin[],
  ) {}

  private findAttempt(paymentId: string) {
    return this.prisma.paymentAttempt.findFirst({
      where: { externalId: paymentId },
      include: {
        paymentMethod: true,
        transaction: { include: { merchant: true } },
      },
    });
  }

  // Upiši konačan rezultat. Poziva ga i poruka od banke i naknadna provera,
  // pa mora biti IDEMPOTENTNO: drugi put za isto plaćanje ne menja ništa.
  async finalize(paymentId: string, result: FinalResult) {
    const attempt = await this.findAttempt(paymentId);
    if (!attempt) {
      throw new NotFoundException('Nepoznat PAYMENT_ID');
    }

    const changed = await this.prisma.$transaction(async (tx) => {
      // Menja se samo ako pokušaj još nije završen
      const attemptUpdate = await tx.paymentAttempt.updateMany({
        where: { id: attempt.id, status: { in: ['INITIATED', 'PENDING'] } },
        data: {
          status: result.status,
          globalTransactionId: result.globalTransactionId,
          acquirerTimestamp: result.acquirerTimestamp
            ? new Date(result.acquirerTimestamp)
            : null,
        },
      });
      if (attemptUpdate.count === 0) return false;

      const txUpdate = await tx.transaction.updateMany({
        where: {
          id: attempt.transactionId,
          status: { in: ['CREATED', 'PENDING'] },
        },
        data: { status: result.status, finalizedAt: new Date() },
      });
      return txUpdate.count === 1;
    });

    // Prodavca obaveštavamo tek kad je promena upisana, i samo jednom
    if (changed) {
      const t = attempt.transaction;
      this.notifier.notify({
        webhookUrl: t.merchant.webhookUrl,
        pspTransactionId: t.id,
        merchantOrderId: t.merchantOrderId,
        status: result.status,
        amount: t.amount.toFixed(2),
        currency: t.currency,
        paymentMethod: attempt.paymentMethod.code,
        globalTransactionId: result.globalTransactionId,
      });
    }
    return { ok: true };
  }

  // Naknadna provera kod banke (kad poruka ne stigne – spec. slučajevi 2 i 5)
  async checkWithProvider(paymentId: string) {
    const attempt = await this.findAttempt(paymentId);
    if (!attempt || !['INITIATED', 'PENDING'].includes(attempt.status)) return;

    const plugin = this.plugins.find((p) =>
      p.codes.includes(attempt.paymentMethod.code),
    );
    if (!plugin) return;

    const result = await plugin.checkStatus(paymentId);
    if (result.status !== 'PENDING') {
      await this.finalize(paymentId, {
        status: result.status,
        globalTransactionId: result.globalTransactionId,
        acquirerTimestamp: result.acquirerTimestamp,
      });
    }
  }

  // Kupac se vratio sa stranice banke: gde da ga pošaljemo?
  async result(paymentId: string) {
    let attempt = await this.findAttempt(paymentId);
    if (!attempt) {
      throw new NotFoundException('Nepoznat PAYMENT_ID');
    }

    // Ne oslanjamo se na to da je poruka od banke stigla – proveri odmah
    if (attempt.transaction.status === 'PENDING') {
      try {
        await this.checkWithProvider(paymentId);
        attempt = (await this.findAttempt(paymentId))!;
      } catch {
        // banka nedostupna → kupac čeka, proveravaćemo ponovo
      }
    }

    const t = attempt.transaction;
    const query = `?merchantOrderId=${encodeURIComponent(t.merchantOrderId)}&pspTransactionId=${t.id}`;

    let redirectUrl: string | null = null;
    if (t.status === 'SUCCESS') redirectUrl = t.merchant.successUrl + query;
    else if (t.status === 'ERROR') redirectUrl = t.merchant.errorUrl + query;
    else if (t.status !== 'PENDING' && t.status !== 'CREATED') {
      redirectUrl = t.merchant.failedUrl + query; // FAILED, EXPIRED, CANCELLED
    }

    return { status: t.status, redirectUrl };
  }
}