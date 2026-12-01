import { BadGatewayException, Injectable } from '@nestjs/common';

export interface PspTransaction {
  pspTransactionId: string;
  merchantOrderId: string;
  amount: string;
  currency: string;
  status: string; // CREATED, PENDING, SUCCESS, FAILED, ERROR, CANCELLED, EXPIRED
  checkoutUrl: string;
}

// Klijent za PSP API. Parking je za PSP "prodavac" i predstavlja se API ključem
// koji je dobio u PSP Dashboard-u.
@Injectable()
export class PspService {
  private get baseUrl() {
    return process.env.PSP_API_URL ?? 'http://localhost:3002/api';
  }

  private headers() {
    return {
      'Content-Type': 'application/json',
      Authorization: `ApiKey ${process.env.PSP_API_KEY ?? ''}`,
    };
  }

  private async call(path: string, init: RequestInit): Promise<PspTransaction> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        headers: this.headers(),
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      throw new BadGatewayException('PSP trenutno nije dostupan');
    }
    if (!response.ok) {
      throw new BadGatewayException(`PSP je odbio zahtev (${response.status})`);
    }
    return (await response.json()) as PspTransaction;
  }

  // Tabela 1: MERCHANT_ORDER_ID, MERCHANT_TIMESTAMP, AMOUNT, CURRENCY
  createTransaction(order: {
    merchantOrderId: string;
    createdAt: Date;
    amount: string;
    currency: string;
  }) {
    return this.call('/transactions', {
      method: 'POST',
      body: JSON.stringify({
        merchantOrderId: order.merchantOrderId,
        merchantTimestamp: order.createdAt.toISOString(),
        amount: order.amount,
        currency: order.currency,
      }),
    });
  }

  // Provera statusa direktno kod PSP-a (ne verujemo slepo webhook poruci)
  getTransaction(pspTransactionId: string) {
    return this.call(`/transactions/${pspTransactionId}`, { method: 'GET' });
  }
}