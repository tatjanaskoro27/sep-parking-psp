import { IsInt, IsString, IsUUID, Matches, Max, Min } from 'class-validator';

// TODO (Aleksandra): kad budu zone i cenovnik, iznos računa BEKEND
// iz zone i trajanja, a frontend šalje samo zoneId + durationMin.
export class CreateOrderDto {
  @IsUUID()
  vehicleId!: string;

  @IsString()
  zoneId!: string;

  @IsInt()
  @Min(1)
  @Max(24 * 60)
  durationMin!: number;

  @Matches(/^(?!0+(\.0+)?$)\d{1,10}(\.\d{1,2})?$/, {
    message: 'amount mora biti pozitivan iznos, npr. "250.00"',
  })
  amount!: string;

  @Matches(/^[A-Z]{3}$/, { message: 'currency mora biti npr. RSD' })
  currency!: string;

  // Frontend generiše jednom po kliku "Plati" (npr. crypto.randomUUID())
  @IsUUID()
  idempotencyKey!: string;
}