import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import { Request } from 'express';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreatePartnershipDto } from './dto/create-partnership.dto';
import { PartnershipsService } from './partnerships.service';

type AuthenticatedRequest = Request & {
  user: {
    userId: string;
    email: string;
  };
};

@Controller()
@UseGuards(JwtAuthGuard)
export class PartnershipsController {
  constructor(
    private readonly partnershipsService: PartnershipsService,
  ) {}

  @Get('organisations/:organisationId/partnerships')
  findForOrganisation(
    @Req() request: AuthenticatedRequest,
    @Param('organisationId') organisationId: string,
  ) {
    return this.partnershipsService.findForOrganisation(
      request.user.userId,
      organisationId,
    );
  }

  @Post('organisations/:organisationId/needs/:needId/partnerships')
  create(
    @Req() request: AuthenticatedRequest,
    @Param('organisationId') organisationId: string,
    @Param('needId') needId: string,
    @Body() dto: CreatePartnershipDto,
  ) {
    return this.partnershipsService.create(
      request.user.userId,
      needId,
      organisationId,
      dto,
    );
  }

  @Patch('partnerships/:id/accept')
  accept(
    @Req() request: AuthenticatedRequest,
    @Param('id') partnershipId: string,
  ) {
    return this.partnershipsService.accept(
      request.user.userId,
      partnershipId,
    );
  }

  @Patch('partnerships/:id/reject')
  reject(
    @Req() request: AuthenticatedRequest,
    @Param('id') partnershipId: string,
  ) {
    return this.partnershipsService.reject(
      request.user.userId,
      partnershipId,
    );
  }
}
