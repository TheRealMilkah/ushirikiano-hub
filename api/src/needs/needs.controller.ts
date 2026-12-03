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
import { CreateNeedDto } from './dto/create-need.dto';
import { UpdateNeedDto } from './dto/update-need.dto';
import { NeedsService } from './needs.service';

type AuthenticatedRequest = Request & {
  user: {
    userId: string;
    email: string;
  };
};

@Controller()
export class NeedsController {
  constructor(private readonly needsService: NeedsService) {}

  @Post('organisations/:organisationId/needs')
  @UseGuards(JwtAuthGuard)
  create(
    @Req() request: AuthenticatedRequest,
    @Param('organisationId') organisationId: string,
    @Body() dto: CreateNeedDto,
  ) {
    return this.needsService.create(
      request.user.userId,
      organisationId,
      dto,
    );
  }

  @Get('needs')
  findAll(@Query('organisationId') organisationId?: string) {
    return this.needsService.findAll(organisationId);
  }

  @Get('needs/:id')
  findOne(@Param('id') needId: string) {
    return this.needsService.findOne(needId);
  }

  @Patch('needs/:id')
  @UseGuards(JwtAuthGuard)
  update(
    @Req() request: AuthenticatedRequest,
    @Param('id') needId: string,
    @Body() dto: UpdateNeedDto,
  ) {
    return this.needsService.update(
      request.user.userId,
      needId,
      dto,
    );
  }

  @Patch('needs/:id/cancel')
  @UseGuards(JwtAuthGuard)
  cancel(
    @Req() request: AuthenticatedRequest,
    @Param('id') needId: string,
  ) {
    return this.needsService.cancel(
      request.user.userId,
      needId,
    );
  }
}
