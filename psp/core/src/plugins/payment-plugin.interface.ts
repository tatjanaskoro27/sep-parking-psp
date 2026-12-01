// Ugovor koji mora da ispuni svaki način plaćanja (plug-in).
// Novi način plaćanja (npr. PayPal) = nova klasa koja implementira ovo
// i registruje se u plugins.module.ts – ostatak PSP-a se ne menja.

export interface InitPaymentInput {
  attemptId: string;
  method: string; // CARD, QR...
  stan: string; // STAN (tabela 2)
  pspTimestamp: Date; // PSP_TIMESTAMP (tabela 2)
  amount: string;
  currency: string;
  bankMerchantId: string | null; // MERCHANT_ID koji je izdala banka
}

export interface InitPaymentResult {
  redirectUrl: string; // kuda šaljemo kupca (npr. PAYMENT_URL banke)
  externalId: string; // ID kod eksternog sistema (npr. PAYMENT_ID)
}

// Konačan status koji plug-in pročita od eksternog sistema (npr. banke)
export interface PaymentStatusResult {
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'EXPIRED';
  globalTransactionId: string | null;
  acquirerTimestamp: string | null;
}

export interface PaymentPlugin {
  readonly codes: string[]; // koje načine plaćanja ovaj plug-in obrađuje
  initPayment(input: InitPaymentInput): Promise<InitPaymentResult>;
  // Naknadna provera statusa (kad poruka o rezultatu ne stigne)
  checkStatus(externalId: string): Promise<PaymentStatusResult>;
}

// "Ime" pod kojim Nest čuva listu svih plug-inova
export const PAYMENT_PLUGINS = 'PAYMENT_PLUGINS';