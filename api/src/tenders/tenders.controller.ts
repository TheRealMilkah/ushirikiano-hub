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
import { CreateTenderDto } from './dto/create-tender.dto';
import { UpdateTenderDto } from './dto/update-tender.dto';
import { TenderQueryDto } from './dto/tender-query.dto';
import { TendersService } from './tenders.service';

type AuthenticatedRequest = Request & {
  user: { userId: string; email: string };
};

@Controller()
export class TendersController {
  constructor(private readonly tendersService: TendersService) {}

  @Get('tenders')
  findAll(@Query() query: TenderQueryDto) {
    return this.tendersService.findAll(query);
  }

  @Get('tenders/:id')
  findOne(@Param('id') id: string) {
    return this.tendersService.findOne(id);
  }

  @Post('organisations/:organisationId/tenders')
  @UseGuards(JwtAuthGuard)
  create(
    @Req() request: AuthenticatedRequest,
    @Param('organisationId') organisationId: string,
    @Body() dto: CreateTenderDto,
  ) {
    return this.tendersService.create(request.user.userId, organisationId, dto);
  }

  @Patch('tenders/:id')
  @UseGuards(JwtAuthGuard)
  update(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateTenderDto,
  ) {
    return this.tendersService.update(request.user.userId, id, dto);
  }
}
