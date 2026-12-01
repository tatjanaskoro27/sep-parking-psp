import { Injectable, Logger } from '@nestjs/common';

export interface MerchantNotification {
  webhookUrl: string;
  pspTransactionId: string;
  merchantOrderId: string;
  status: string;
  amount: string;
  currency: string;
  paymentMethod: string;
  globalTransactionId: string | null;
}

const RETRY_DELAYS_MS = [0, 5_000, 30_000, 120_000]; // 4 pokušaja

// Asinhrono obaveštavanje prodavca (npr. parkinga) o konačnom statusu.
// Spor ili nedostupan prodavac NE blokira PSP: šaljemo u pozadini i ponavljamo.
// Prodavac ne treba slepo da veruje poruci – proverava status preko
// GET /api/transactions/:id sa svojim API ključem.
@Injectable()
export class MerchantNotifierService {
  private readonly logger = new Logger(MerchantNotifierService.name);

  notify(data: MerchantNotification) {
    void this.send(data, 0);
  }

  private async send(data: MerchantNotification, attempt: number) {
    const { webhookUrl, ...body } = data;
    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(5_000), // ne čekaj spor server večno
      });
      if (response.ok) return;
      this.logger.warn(`Prodavac je odgovorio ${response.status}`);
    } catch {
      this.logger.warn(`Prodavac nije dostupan (pokušaj ${attempt + 1})`);
    }

    const next = attempt + 1;
    if (next < RETRY_DELAYS_MS.length) {
      setTimeout(() => void this.send(data, next), RETRY_DELAYS_MS[next]);
    } else {
      this.logger.error(
        `Odustajem od obaveštenja za ${data.pspTransactionId} – prodavac će proveriti status sam`,
      );
    }
  }
}