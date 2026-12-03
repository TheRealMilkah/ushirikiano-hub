import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateClaimRequestDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  fullName: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  position: string;

  @IsEmail()
  @MaxLength(180)
  workEmail: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  explanation: string;
}
