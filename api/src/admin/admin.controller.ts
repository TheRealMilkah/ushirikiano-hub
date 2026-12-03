import { Body, Controller, Get, Param, Patch, Req, UseGuards, BadRequestException } from '@nestjs/common';
import { Request } from 'express';

import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminGuard } from '../auth/admin.guard';

@Controller('admin')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  getDashboard() {
    return this.adminService.getDashboard();
  }

  @Get('organisation-claims')
  getClaimRequests() {
    return this.adminService.getClaimRequests();
  }

  @Patch('organisation-claims/:id')
  reviewClaimRequest(
    @Param('id') claimId: string,
    @Req() request: Request & { user: { userId: string } },
    @Body() body: { decision?: string; reviewNotes?: string },
  ) {
    if (body.decision !== 'APPROVED' && body.decision !== 'REJECTED') {
      throw new BadRequestException(
        'Decision must be APPROVED or REJECTED.',
      );
    }

    return this.adminService.reviewClaimRequest(
      claimId,
      request.user.userId,
      body.decision,
      body.reviewNotes,
    );
  }
}
