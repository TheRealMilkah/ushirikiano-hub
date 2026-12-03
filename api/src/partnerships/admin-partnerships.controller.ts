import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminGuard } from '../auth/admin.guard';
import { PartnershipsService } from './partnerships.service';

@Controller('admin/partnerships')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminPartnershipsController {
  constructor(private readonly partnershipsService: PartnershipsService) {}

  @Get()
  findAll() {
    return this.partnershipsService.findAllForAdmin();
  }
}
