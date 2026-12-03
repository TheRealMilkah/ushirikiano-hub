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
import { CreateOfferDto } from './dto/create-offer.dto';
import { UpdateOfferDto } from './dto/update-offer.dto';
import { OffersService } from './offers.service';

type AuthenticatedRequest = Request & {
  user: {
    userId: string;
    email: string;
  };
};

@Controller()
export class OffersController {
  constructor(private readonly offersService: OffersService) {}

  @Post('organisations/:organisationId/offers')
  @UseGuards(JwtAuthGuard)
  create(
    @Req() request: AuthenticatedRequest,
    @Param('organisationId') organisationId: string,
    @Body() dto: CreateOfferDto,
  ) {
    return this.offersService.create(
      request.user.userId,
      organisationId,
      dto,
    );
  }

  @Get('offers')
  findAll(@Query('organisationId') organisationId?: string) {
    return this.offersService.findAll(organisationId);
  }

  @Get('offers/:id')
  findOne(@Param('id') offerId: string) {
    return this.offersService.findOne(offerId);
  }

  @Patch('offers/:id')
  @UseGuards(JwtAuthGuard)
  update(
    @Req() request: AuthenticatedRequest,
    @Param('id') offerId: string,
    @Body() dto: UpdateOfferDto,
  ) {
    return this.offersService.update(
      request.user.userId,
      offerId,
      dto,
    );
  }

  @Patch('offers/:id/cancel')
  @UseGuards(JwtAuthGuard)
  cancel(
    @Req() request: AuthenticatedRequest,
    @Param('id') offerId: string,
  ) {
    return this.offersService.cancel(
      request.user.userId,
      offerId,
    );
  }
}
