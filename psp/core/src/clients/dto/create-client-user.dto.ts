import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateClientUserDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(12) // PCI DSS 8.3.6
  @MaxLength(72)
  password!: string;
}