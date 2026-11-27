import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class CreateVehicleDto {
  // Dozvoljena slova, brojevi, razmak i crtica, npr. "NS 123-AB"
  @IsString()
  @Matches(/^[A-Za-zČĆŽŠĐčćžšđ0-9 -]{3,12}$/, {
    message: 'Registarska oznaka nije ispravna',
  })
  plate!: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  label?: string;
}
