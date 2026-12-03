import { PartialType } from '@nestjs/mapped-types';
import { IsEnum, IsOptional } from 'class-validator';
import { TenderStatus } from '@prisma/client';
import { CreateTenderDto } from './create-tender.dto';

export class UpdateTenderDto extends PartialType(CreateTenderDto) {
  @IsOptional()
  @IsEnum(TenderStatus)
  status?: TenderStatus;
}
