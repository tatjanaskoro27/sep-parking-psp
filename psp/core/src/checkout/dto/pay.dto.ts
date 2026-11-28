import { Matches } from 'class-validator';

export class PayDto {
  @Matches(/^[A-Z_]{2,20}$/, { message: 'Neispravan način plaćanja' })
  method!: string;
}