import { Transform } from 'class-transformer';
import {
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';

export class CreatePartnershipDto {
  @IsUUID()
  offerId: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  agreedQuantity: number;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(1000)
  message?: string;
}
