/**
 * Ugovor koji mora da ispuni svaki način plaćanja (plug-in) u PSP-u.
 *
 * Svaki plug-in (kartica, QR, PayPal, kripto...) je poseban servis koji se
 * registruje u PSP core-u. Novi način plaćanja (npr. Payoneer) dodaje se
 * implementacijom ovog ugovora, bez izmene i gašenja PSP core-a.
 *
 * Ovo je početni predlog – menjajte ga kroz dizajn sistema (KT1).
 */

export type PaymentMethodCode = 'CARD' | 'QR' | 'PAYPAL' | 'CRYPTO' | (string & {});

export type TransactionStatus =
  | 'CREATED'
  | 'PENDING'
  | 'SUCCESS'
  | 'FAILED'
  | 'ERROR'
  | 'CANCELLED'
  | 'REFUNDED';

export interface InitPaymentRequest {
  /** Interni ID transakcije u PSP-u */
  pspTransactionId: string;
  merchantId: string;
  merchantOrderId: string;
  amount: string; // decimalni iznos kao string – nikad float za novac
  currency: string; // ISO 4217, npr. "EUR", "RSD"
}

export interface InitPaymentResult {
  /** URL na koji PSP preusmerava kupca (stranica banke, PayPal, kripto...) */
  redirectUrl: string;
  /** ID transakcije kod eksternog servisa (PAYMENT_ID, PayPal order ID, tx hash...) */
  externalId: string;
}

export interface PaymentStatusResult {
  status: TransactionStatus;
  externalId: string;
  globalTransactionId?: string;
  timestamp: string;
}

export interface PaymentPlugin {
  readonly code: PaymentMethodCode;
  readonly displayName: string;

  initPayment(req: InitPaymentRequest): Promise<InitPaymentResult>;
  /** Naknadna provera statusa (kašnjenje potvrde, nedostupan servis) */
  checkStatus(externalId: string): Promise<PaymentStatusResult>;
  /** Refundacija istim načinom plaćanja */
  refund(externalId: string, amount: string): Promise<PaymentStatusResult>;
}
