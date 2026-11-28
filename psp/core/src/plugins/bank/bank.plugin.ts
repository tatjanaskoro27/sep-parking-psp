import {
  BadGatewayException,
  BadRequestException,
  Injectable,
} from '@nestjs/common';
import type {
  InitPaymentInput,
  InitPaymentResult,
  PaymentPlugin,
} from '../payment-plugin.interface.js';

// Kartica i QR idu preko iste banke (Acquirer). Razlika je samo u tome
// šta banka prikaže kupcu: formu za karticu ili IPS QR kod.
@Injectable()
export class BankPlugin implements PaymentPlugin {
  readonly codes = ['CARD', 'QR'];

  async initPayment(input: InitPaymentInput): Promise<InitPaymentResult> {
    if (!input.bankMerchantId) {
      throw new BadRequestException(
        'Prodavac nema MERCHANT_ID banke – podesi ga u Dashboard-u',
      );
    }

    const bankUrl = process.env.BANK_API_URL ?? 'http://localhost:3003/api';

    let response: Response;
    try {
      // Tabela 2 iz specifikacije
      response = await fetch(`${bankUrl}/payment-requests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Psp-Key': process.env.BANK_API_KEY ?? '',
        },
        body: JSON.stringify({
          merchantId: input.bankMerchantId,
          amount: input.amount,
          currency: input.currency,
          stan: input.stan,
          pspTimestamp: input.pspTimestamp.toISOString(),
          method: input.method,
        }),
      });
    } catch {
      throw new BadGatewayException('Banka trenutno nije dostupna');
    }

    if (!response.ok) {
      throw new BadGatewayException(
        `Banka je odbila zahtev (${response.status})`,
      );
    }

    const data = (await response.json()) as {
      paymentId: string;
      paymentUrl: string;
    };
    return { redirectUrl: data.paymentUrl, externalId: data.paymentId };
  }
}