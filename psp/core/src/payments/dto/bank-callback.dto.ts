import { IsIn, IsISO8601, IsString, Matches } from 'class-validator';

// Šta banka šalje PSP-u posle plaćanja
export class BankCallbackDto {
  @IsString()
  paymentId!: string; // PAYMENT_ID

  @IsString()
  merchantId!: string; // MERCHANT_ID banke

  @Matches(/^\d{6}$/)
  stan!: string; // STAN

  @IsISO8601()
  pspTimestamp!: string; // PSP_TIMESTAMP

  @IsIn(['SUCCESS', 'FAILED'])
  status!: 'SUCCESS' | 'FAILED';

  @IsString()
  globalTransactionId!: string; // GLOBAL_TRANSACTION_ID

  @IsISO8601()
  acquirerTimestamp!: string; // ACQUIRER_TIMESTAMP
}