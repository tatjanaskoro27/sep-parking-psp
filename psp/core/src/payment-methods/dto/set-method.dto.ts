import { IsBoolean } from 'class-validator';

export class SetMethodDto {
  @IsBoolean()
  active!: boolean;
}