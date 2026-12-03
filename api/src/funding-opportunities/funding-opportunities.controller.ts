import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateFundingOpportunityDto } from './dto/create-funding-opportunity.dto';
import { UpdateFundingOpportunityDto } from './dto/update-funding-opportunity.dto';
import { FundingOpportunityQueryDto } from './dto/funding-opportunity-query.dto';
import { FundingOpportunitiesService } from './funding-opportunities.service';

type AuthenticatedRequest = Request & {
  user: { userId: string; email: string };
};

@Controller()
export class FundingOpportunitiesController {
  constructor(
    private readonly fundingService: FundingOpportunitiesService,
  ) {}

  @Get('funding-opportunities')
  findAll(@Query() query: FundingOpportunityQueryDto) {
    return this.fundingService.findAll(query);
  }

  @Get('funding-opportunities/:id')
  findOne(@Param('id') id: string) {
    return this.fundingService.findOne(id);
  }

  @Post('organisations/:organisationId/funding-opportunities')
  @UseGuards(JwtAuthGuard)
  create(
    @Req() request: AuthenticatedRequest,
    @Param('organisationId') organisationId: string,
    @Body() dto: CreateFundingOpportunityDto,
  ) {
    return this.fundingService.create(
      request.user.userId,
      organisationId,
      dto,
    );
  }

  @Patch('funding-opportunities/:id')
  @UseGuards(JwtAuthGuard)
  update(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateFundingOpportunityDto,
  ) {
    return this.fundingService.update(request.user.userId, id, dto);
  }
}
