import { Module } from '@nestjs/common';
import { FundingOpportunitiesController } from './funding-opportunities.controller';
import { AdminFundingOpportunitiesController } from './admin-funding-opportunities.controller';
import { FundingOpportunitiesService } from './funding-opportunities.service';

@Module({
  controllers: [
    FundingOpportunitiesController,
    AdminFundingOpportunitiesController,
  ],
  providers: [FundingOpportunitiesService],
  exports: [FundingOpportunitiesService],
})
export class FundingOpportunitiesModule {}
