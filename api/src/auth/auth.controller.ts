import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import { Request } from 'express';
import { PlatformRole } from '@prisma/client';

import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  getProfile(
    @Req()
    request: Request & {
      user: {
        userId: string;
        email: string;
        platformRole: PlatformRole;
      };
    },
  ) {
    return request.user;
  }

  @Get('dashboard')
  @UseGuards(JwtAuthGuard)
  getDashboard(
    @Req()
    request: Request & {
      user: {
        userId: string;
        email: string;
        platformRole: PlatformRole;
      };
    },
  ) {
    return this.authService.getDashboard(request.user.userId);
  }

}
