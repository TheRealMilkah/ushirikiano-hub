
import {
  Injectable,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';

import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.toLowerCase();

    const passwordHash = await bcrypt.hash(dto.password, 12);

    try {
      const user = await this.prisma.user.create({
        data: {
          firstName: dto.firstName,
          lastName: dto.lastName,
          email,
          passwordHash,
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          platformRole: true,
        },
      });

      const accessToken = await this.jwtService.signAsync({
        sub: user.id,
        email: user.email,
      });

      return {
        message: 'Registration successful.',
        accessToken,
        tokenType: 'Bearer',
        user,
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'An account with this email already exists.',
        );
      }

      throw error;
    }
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: {
        email: dto.email.toLowerCase(),
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const passwordMatches = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );

    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('This account is inactive. Contact an administrator.');
    }

    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
    });

    return {
      message: 'Login successful.',
      accessToken,
      tokenType: 'Bearer',
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        platformRole: user.platformRole,
      },
    };
  }

  async getDashboard(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        platformRole: true,
        createdAt: true,
        memberships: {
          orderBy: { joinedAt: 'asc' },
          select: {
            role: true,
            joinedAt: true,
            organisation: {
              select: {
                id: true,
                name: true,
                type: true,
                country: true,
                county: true,
                verificationStatus: true,
                isDirectoryListed: true,
                _count: {
                  select: {
                    needs: true,
                    offers: true,
                    fundingOpportunities: true,
                    tenders: true,
                  },
                },
                needs: {
                  orderBy: { createdAt: 'desc' },
                  take: 3,
                  select: {
                    id: true,
                    title: true,
                    category: true,
                    status: true,
                    quantity: true,
                    unit: true,
                    createdAt: true,
                  },
                },
                offers: {
                  orderBy: { createdAt: 'desc' },
                  take: 3,
                  select: {
                    id: true,
                    title: true,
                    category: true,
                    status: true,
                    quantity: true,
                    unit: true,
                    createdAt: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('User account could not be found.');
    }

    const organisationIds = user.memberships.map(
      (membership) => membership.organisation.id,
    );

    const partnerships = organisationIds.length
      ? await this.prisma.partnership.findMany({
          where: {
            OR: [
              { requestedByOrganisationId: { in: organisationIds } },
              { need: { is: { organisationId: { in: organisationIds } } } },
              { offer: { is: { organisationId: { in: organisationIds } } } },
            ],
          },
          orderBy: { createdAt: 'desc' },
          take: 10,
          select: {
            id: true,
            status: true,
            agreedQuantity: true,
            message: true,
            createdAt: true,
            respondedAt: true,
            need: {
              select: {
                id: true,
                title: true,
                organisation: { select: { id: true, name: true } },
              },
            },
            offer: {
              select: {
                id: true,
                title: true,
                organisation: { select: { id: true, name: true } },
              },
            },
            requestedByOrganisation: {
              select: { id: true, name: true },
            },
          },
        })
      : [];

    return {
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        platformRole: user.platformRole,
        createdAt: user.createdAt,
      },
      organisations: user.memberships.map((membership) => ({
        role: membership.role,
        joinedAt: membership.joinedAt,
        ...membership.organisation,
      })),
      partnerships,
      summary: {
        organisations: user.memberships.length,
        needs: user.memberships.reduce(
          (total, membership) => total + membership.organisation._count.needs,
          0,
        ),
        offers: user.memberships.reduce(
          (total, membership) => total + membership.organisation._count.offers,
          0,
        ),
        partnerships: partnerships.length,
      },
    };
  }

}
