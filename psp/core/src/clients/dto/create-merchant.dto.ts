import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsString,
  IsUrl,
  MinLength,
} from 'class-validator';

export class CreateMerchantDto {
  @IsString()
  @MinLength(2)
  name!: string;

  // require_tld: false → dozvoljava http://localhost:3001/...
  @IsUrl({ require_tld: false })
  webhookUrl!: string;

  @IsUrl({ require_tld: false })
  successUrl!: string;

  @IsUrl({ require_tld: false })
  failedUrl!: string;

  @IsUrl({ require_tld: false })
  errorUrl!: string;

  // Prodavac mora od starta imati bar jedan način plaćanja
  @IsArray()
  @ArrayMinSize(1, { message: 'Izaberi bar jedan način plaćanja' })
  @IsIn(['CARD', 'QR', 'PAYPAL', 'CRYPTO'], { each: true })
  methodCodes!: string[];
}