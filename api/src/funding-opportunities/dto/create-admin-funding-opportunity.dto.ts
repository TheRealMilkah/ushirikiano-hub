import { IsEnum, IsUUID } from 'class-validator';
import { FundingOpportunityStatus } from '@prisma/client';
import { CreateFundingOpportunityDto } from './create-funding-opportunity.dto';

export class CreateAdminFundingOpportunityDto extends CreateFundingOpportunityDto {
  @IsUUID()
  organisationId: string;

  @IsEnum(FundingOpportunityStatus)
  status: FundingOpportunityStatus;
}
