import { Injectable, Logger } from '@nestjs/common';

export interface PaymentResult {
  paymentId: string;
  merchantId: string; // MERCHANT_ID banke
  stan: string;
  pspTimestamp: Date;
  status: 'SUCCESS' | 'FAILED';
  globalTransactionId: string;
  acquirerTimestamp: Date;
}

// Banka javlja PSP-u rezultat plaćanja.
// Ako PSP ne odgovori, NE ruši plaćanje – PSP će sam proveriti status.
@Injectable()
export class PspNotifierService {
  private readonly logger = new Logger(PspNotifierService.name);

  async notify(result: PaymentResult) {
    const url =
      process.env.PSP_CALLBACK_URL ?? 'http://localhost:3002/api/bank/callback';
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Bank-Key': process.env.PSP_API_KEY ?? '',
        },
        body: JSON.stringify(result),
      });
      if (!response.ok) {
        this.logger.warn(`PSP je odgovorio ${response.status}`);
      }
    } catch {
      this.logger.warn('PSP nije dostupan – proveriće status sam');
    }
  }
}