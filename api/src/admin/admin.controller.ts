import { Body, Controller, Get, Param, Patch, Query, Req, UseGuards, BadRequestException, Res, NotFoundException } from '@nestjs/common';
import { Request } from 'express';
import type { Response } from 'express';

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

  @Get('verification-documents')
  getVerificationDocuments() {
    return this.adminService.getVerificationDocuments();
  }

  @Get('verification-documents/:id/download')
  async downloadVerificationDocument(
    @Param('id') documentId: string,
    @Res() response: Response,
  ) {
    const document = await this.adminService.downloadVerificationDocument(documentId);

    response.setHeader('Content-Type', document.mimeType);
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="${document.fileName.replace(/["\\\\]/g, '')}"`,
    );
    response.setHeader('X-Content-Type-Options', 'nosniff');
    if (!document.fileData) {
      throw new NotFoundException('Verification file data is unavailable.');
    }
    response.send(Buffer.from(document.fileData));
  }

  @Patch('verification-documents/:id')
  reviewVerificationDocument(
    @Param('id') documentId: string,
    @Req() request: Request & { user: { userId: string } },
    @Body() body: {
      decision?: string;
      reviewNotes?: string;
    },
  ) {
    if (!['APPROVED', 'REJECTED', 'REQUESTED_INFO'].includes(body.decision ?? '')) {
      throw new BadRequestException(
        'Decision must be APPROVED, REJECTED or REQUESTED_INFO.',
      );
    }

    if (body.decision === 'REQUESTED_INFO' && !body.reviewNotes?.trim()) {
      throw new BadRequestException(
        'Provide notes explaining what additional information is required.',
      );
    }

    return this.adminService.reviewVerificationDocument(
      documentId,
      request.user.userId,
      body.decision as 'APPROVED' | 'REJECTED' | 'REQUESTED_INFO',
      body.reviewNotes,
    );
  }

  @Get('users')
  getUsers(
    @Query('q') search?: string,
    @Query('role') role?: string,
    @Query('status') status?: string,
  ) {
    if (role && role !== 'USER' && role !== 'ADMIN') {
      throw new BadRequestException('Role must be USER or ADMIN.');
    }
    if (status && status !== 'active' && status !== 'inactive') {
      throw new BadRequestException('Status must be active or inactive.');
    }
    return this.adminService.getUsers(
      search,
      role as 'USER' | 'ADMIN' | undefined,
      status as 'active' | 'inactive' | undefined,
    );
  }

  @Get('users/:id')
  getUserDetails(@Param('id') userId: string) {
    return this.adminService.getUserDetails(userId);
  }

  @Patch('users/:id/role')
  updateUserRole(
    @Param('id') userId: string,
    @Req() request: Request & { user: { userId: string } },
    @Body() body: { role?: string },
  ) {
    if (body.role !== 'USER' && body.role !== 'ADMIN') {
      throw new BadRequestException('Role must be USER or ADMIN.');
    }
    return this.adminService.updateUserRole(
      userId,
      request.user.userId,
      body.role,
    );
  }

  @Patch('users/:id/status')
  updateUserStatus(
    @Param('id') userId: string,
    @Req() request: Request & { user: { userId: string } },
    @Body() body: { isActive?: boolean },
  ) {
    if (typeof body.isActive !== 'boolean') {
      throw new BadRequestException('isActive must be a boolean.');
    }
    return this.adminService.updateUserStatus(
      userId,
      request.user.userId,
      body.isActive,
    );
  }

}
