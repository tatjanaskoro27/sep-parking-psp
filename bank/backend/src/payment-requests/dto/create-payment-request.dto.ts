import { IsIn, IsISO8601, IsString, Matches } from 'class-validator';

// Tabela 2 iz specifikacije: šta PSP šalje banci
export class CreatePaymentRequestDto {
  @IsString()
  merchantId!: string; // MERCHANT_ID koji je izdala banka

  @Matches(/^(?!0+(\.0+)?$)\d{1,13}(\.\d{1,2})?$/, {
    message: 'amount mora biti pozitivan iznos, npr. "250.00"',
  })
  amount!: string;

  @Matches(/^[A-Z]{3}$/, { message: 'currency mora biti npr. RSD ili EUR' })
  currency!: string;

  @Matches(/^\d{6}$/, { message: 'stan mora imati 6 cifara' })
  stan!: string;

  @IsISO8601()
  pspTimestamp!: string;

  @IsIn(['CARD', 'QR'])
  method!: 'CARD' | 'QR';
}