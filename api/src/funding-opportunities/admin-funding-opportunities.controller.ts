import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminGuard } from '../auth/admin.guard';
import { FundingOpportunitiesService } from './funding-opportunities.service';
import { CreateAdminFundingOpportunityDto } from './dto/create-admin-funding-opportunity.dto';
import { UpdateFundingOpportunityDto } from './dto/update-funding-opportunity.dto';

@Controller('admin/funding-opportunities')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminFundingOpportunitiesController {
  constructor(
    private readonly fundingService: FundingOpportunitiesService,
  ) {}

  @Get()
  findAll() {
    return this.fundingService.findAllForAdmin();
  }

  @Post()
  create(@Body() dto: CreateAdminFundingOpportunityDto) {
    return this.fundingService.createForAdmin(dto);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateFundingOpportunityDto,
  ) {
    return this.fundingService.updateForAdmin(id, dto);
  }
}
