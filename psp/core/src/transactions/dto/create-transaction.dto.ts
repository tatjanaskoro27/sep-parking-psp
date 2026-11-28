import { IsISO8601, IsString, Length, Matches } from 'class-validator';

// Tabela 1 iz specifikacije. MERCHANT_ID i API ključ stižu u zaglavlju,
// a SUCCESS/FAILED/ERROR URL PSP već čuva za prodavca.
export class CreateTransactionDto {
  @IsString()
  @Length(1, 64)
  merchantOrderId!: string;

  @IsISO8601()
  merchantTimestamp!: string;

  // Novac uvek kao string ("250.00"), nikad kao broj – zbog zaokruživanja
  @Matches(/^(?!0+(\.0+)?$)\d{1,13}(\.\d{1,2})?$/, {
    message: 'amount mora biti pozitivan iznos, npr. "250.00"',
  })
  amount!: string;

  @Matches(/^[A-Z]{3}$/, { message: 'currency mora biti npr. RSD ili EUR' })
  currency!: string;
}