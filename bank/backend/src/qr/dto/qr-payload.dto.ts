import { IsString, MaxLength } from 'class-validator';

export class QrPayloadDto {
  @IsString()
  @MaxLength(400)
  payload!: string; // tekst pročitan iz QR koda
}