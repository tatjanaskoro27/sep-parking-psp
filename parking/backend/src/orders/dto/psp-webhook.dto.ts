import { IsString } from 'class-validator';

// Šta PSP šalje parkingu. Koristimo SAMO pspTransactionId,
// a pravi status proveravamo kod PSP-a sa svojim API ključem.
export class PspWebhookDto {
  @IsString()
  pspTransactionId!: string;
}