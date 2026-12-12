import { IsJWT, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class ChangePasswordDto {
  @IsJWT()
  mfaToken!: string;

  // PCI DSS 8.3.6: najmanje 12 karaktera, i slova i brojevi
  @IsString()
  @MinLength(12, { message: 'Lozinka mora imati najmanje 12 karaktera' })
  @MaxLength(72)
  @Matches(/(?=.*[A-Za-z])(?=.*\d)/, {
    message: 'Lozinka mora sadržati i slova i brojeve',
  })
  newPassword!: string;
}