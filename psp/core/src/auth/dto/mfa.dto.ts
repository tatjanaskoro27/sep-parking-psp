import { IsJWT, Matches } from 'class-validator';

export class MfaSetupDto {
  @IsJWT()
  mfaToken!: string;
}

export class MfaVerifyDto {
  @IsJWT()
  mfaToken!: string;

  @Matches(/^\d{6}$/, { message: 'Kod mora imati tačno 6 cifara' })
  code!: string;
}