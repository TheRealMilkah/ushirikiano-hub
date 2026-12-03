import { PartialType } from '@nestjs/mapped-types';
import { IsEnum, IsOptional } from 'class-validator';
import { FundingOpportunityStatus } from '@prisma/client';
import { CreateFundingOpportunityDto } from './create-funding-opportunity.dto';

export class UpdateFundingOpportunityDto extends PartialType(
  CreateFundingOpportunityDto,
) {
  @IsOptional()
  @IsEnum(FundingOpportunityStatus)
  status?: FundingOpportunityStatus;
}
