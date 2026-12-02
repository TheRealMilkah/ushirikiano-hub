import {
  Injectable,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import { OrganisationRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

import { CreateOrganisationDto } from './dto/create-organisation.dto';
import { UpdateOrganisationDto } from './dto/update-organisation.dto';

@Injectable()
export class OrganisationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateOrganisationDto) {
    return this.prisma.organisation.create({
      data: {
        name: dto.name,
        type: dto.type,
        description: dto.description,
        website: dto.website,
        contactEmail: dto.contactEmail,
        contactPhone: dto.contactPhone,
        country: dto.country ?? 'Kenya',
        county: dto.county,
        members: {
          create: {
            userId,
            role: OrganisationRole.OWNER,
          },
        },
      },
      include: {
        members: {
          where: { userId },
          select: {
            role: true,
            joinedAt: true,
          },
        },
      },
    });
  }

  async findAll(userId: string) {
    const memberships = await this.prisma.organisationMember.findMany({
      where: { userId },
      include: {
        organisation: true,
      },
      orderBy: {
        joinedAt: 'desc',
      },
    });

    return memberships.map((membership) => ({
      ...membership.organisation,
      membershipRole: membership.role,
      joinedAt: membership.joinedAt,
    }));
  }

  async findOne(userId: string, organisationId: string) {
    const membership = await this.prisma.organisationMember.findUnique({
      where: {
        organisationId_userId: {
          organisationId,
          userId,
        },
      },
      include: {
        organisation: true,
      },
    });

    if (!membership) {
      throw new NotFoundException(
        'Organisation not found or you are not a member.',
      );
    }

    return {
      ...membership.organisation,
      membershipRole: membership.role,
      joinedAt: membership.joinedAt,
    };
  }

  async update(
    userId: string,
    organisationId: string,
    dto: UpdateOrganisationDto,
  ) {
    const membership = await this.prisma.organisationMember.findUnique({
      where: {
        organisationId_userId: {
          organisationId,
          userId,
        },
      },
    });

    if (!membership) {
      throw new NotFoundException(
        'Organisation not found or you are not a member.',
      );
    }

    if (
      membership.role !== OrganisationRole.OWNER &&
      membership.role !== OrganisationRole.ADMIN
    ) {
      throw new ForbiddenException(
        'Only organisation owners and administrators can update details.',
      );
    }

    return this.prisma.organisation.update({
      where: { id: organisationId },
      data: dto,
    });
  }
}
