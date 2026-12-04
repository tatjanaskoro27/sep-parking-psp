import { IsString, Length, Matches } from 'class-validator';

// Podaci koje kupac unese u formu banke
export class CardPayDto {
  @Matches(/^[\d ]{12,23}$/, { message: 'Broj kartice sme da sadrži samo cifre' })
  pan!: string; // PAN, razmaci su dozvoljeni (1234 5678 ...)

  @Matches(/^\d{2}\/\d{2}$/, { message: 'Datum mora biti u formatu MM/YY' })
  expiry!: string;

  @Matches(/^\d{3}$/, { message: 'Sigurnosni kod ima 3 cifre' })
  cvv!: string; // SECURITY_CODE

  @IsString()
  @Length(2, 60)
  holderName!: string; // CARD_HOLDER_NAME
}