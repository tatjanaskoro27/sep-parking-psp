import { IsInt, IsUUID, Max, Min } from 'class-validator';

// Frontend šalje SAMO šta korisnik bira. Cenu računa bekend iz cenovnika
// zone – korisnik ne može da promeni iznos (spec. slučaj 1).
export class CreateOrderDto {
  @IsUUID()
  vehicleId!: string;

  @IsUUID()
  zoneId!: string;

  @IsInt()
  @Min(1)
  @Max(24 * 60)
  durationMin!: number;

  // Frontend generiše jednom po kliku "Plati" (npr. crypto.randomUUID())
  @IsUUID()
  idempotencyKey!: string;
}