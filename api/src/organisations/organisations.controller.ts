import {
  BadRequestException,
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
import { CreateOrganisationDto } from './dto/create-organisation.dto';
import { UpdateOrganisationDto } from './dto/update-organisation.dto';
import { CreateClaimRequestDto } from './dto/create-claim-request.dto';
import { UploadVerificationDocumentDto } from './dto/upload-verification-document.dto';
import { OrganisationsService } from './organisations.service';

type AuthenticatedRequest = Request & {
  user: {
    userId: string;
    email: string;
  };
};

@Controller('organisations')
export class OrganisationsController {
  constructor(
    private readonly organisationsService: OrganisationsService,
  ) {}

  // Public directory routes
  @Get('directory')
  directory(
    @Query('search') search?: string,
    @Query('type') type?: string,
    @Query('country') country?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.organisationsService.findDirectory({
      search,
      type,
      country,
      page,
      limit,
    });
  }

  @Get('directory/:id')
  directoryProfile(@Param('id') organisationId: string) {
    return this.organisationsService.findDirectoryProfile(organisationId);
  }

  // Authenticated organisation routes
  @Post()
  @UseGuards(JwtAuthGuard)
  create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateOrganisationDto,
  ) {
    return this.organisationsService.create(request.user.userId, dto);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  findAll(@Req() request: AuthenticatedRequest) {
    return this.organisationsService.findAll(request.user.userId);
  }

  @Post(':id/claim')
  @UseGuards(JwtAuthGuard)
  submitClaimRequest(
    @Req() request: AuthenticatedRequest,
    @Param('id') organisationId: string,
    @Body() dto: CreateClaimRequestDto,
  ) {
    return this.organisationsService.submitClaimRequest(
      request.user.userId,
      organisationId,
      dto,
    );
  }

  @Get(':id/claim-status')
  @UseGuards(JwtAuthGuard)
  getMyClaimRequest(
    @Req() request: AuthenticatedRequest,
    @Param('id') organisationId: string,
  ) {
    return this.organisationsService.getMyClaimRequest(
      request.user.userId,
      organisationId,
    );
  }

  @Post(':id/verification-documents')
  @UseGuards(JwtAuthGuard)
  uploadVerificationDocument(
    @Req() request: AuthenticatedRequest,
    @Param('id') organisationId: string,
    @Body() dto: UploadVerificationDocumentDto,
  ) {
    return this.organisationsService.uploadVerificationDocument(
      request.user.userId,
      organisationId,
      dto,
    );
  }

  @Get('my-verification-submissions')
  @UseGuards(JwtAuthGuard)
  getMyVerificationSubmissions(@Req() request: AuthenticatedRequest) {
    return this.organisationsService.getMyVerificationSubmissions(
      request.user.userId,
    );
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  findOne(
    @Req() request: AuthenticatedRequest,
    @Param('id') organisationId: string,
  ) {
    return this.organisationsService.findOne(
      request.user.userId,
      organisationId,
    );
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  update(
    @Req() request: AuthenticatedRequest,
    @Param('id') organisationId: string,
    @Body() dto: UpdateOrganisationDto,
  ) {
    return this.organisationsService.update(
      request.user.userId,
      organisationId,
      dto,
    );
  }
}
