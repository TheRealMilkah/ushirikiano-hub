import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { NeedStatus, OrganisationRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

import { CreateNeedDto } from './dto/create-need.dto';
import { UpdateNeedDto } from './dto/update-need.dto';

@Injectable()
export class NeedsService {
  constructor(private readonly prisma: PrismaService) {}

  private async verifyOrganisationPermission(
    userId: string,
    organisationId: string,
    allowMember = false,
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

    const allowedRoles = allowMember
      ? [
          OrganisationRole.OWNER,
          OrganisationRole.ADMIN,
          OrganisationRole.MEMBER,
        ]
      : [OrganisationRole.OWNER, OrganisationRole.ADMIN];

    if (!allowedRoles.includes(membership.role)) {
      throw new ForbiddenException(
        'You do not have permission to manage this organisation.',
      );
    }

    return membership;
  }

  async create(
    userId: string,
    organisationId: string,
    dto: CreateNeedDto,
  ) {
    await this.verifyOrganisationPermission(
      userId,
      organisationId,
    );

    return this.prisma.need.create({
      data: {
        organisationId,
        title: dto.title,
        description: dto.description,
        category: dto.category,
        quantity: dto.quantity,
        unit: dto.unit,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : undefined,
      },
    });
  }

  async findAll(organisationId?: string) {
    return this.prisma.need.findMany({
      where: {
        ...(organisationId ? { organisationId } : {}),
        status: {
          in: [
            NeedStatus.ACTIVE,
            NeedStatus.PARTIALLY_FULFILLED,
          ],
        },
      },
      include: {
        organisation: {
          select: {
            id: true,
            name: true,
            type: true,
            country: true,
            county: true,
            verificationStatus: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findOne(needId: string) {
    const need = await this.prisma.need.findUnique({
      where: { id: needId },
      include: {
        organisation: {
          select: {
            id: true,
            name: true,
            type: true,
            country: true,
            county: true,
            verificationStatus: true,
          },
        },
      },
    });

    if (!need) {
      throw new NotFoundException('Need not found.');
    }

    return need;
  }

  async update(
    userId: string,
    needId: string,
    dto: UpdateNeedDto,
  ) {
    const need = await this.prisma.need.findUnique({
      where: { id: needId },
    });

    if (!need) {
      throw new NotFoundException('Need not found.');
    }

    await this.verifyOrganisationPermission(
      userId,
      need.organisationId,
    );

    if (
      need.status !== NeedStatus.ACTIVE &&
      need.status !== NeedStatus.PARTIALLY_FULFILLED
    ) {
      throw new ForbiddenException(
        'Only active or partially fulfilled needs can be updated.',
      );
    }

    return this.prisma.need.update({
      where: { id: needId },
      data: {
        ...dto,
        ...(dto.expiresAt !== undefined
          ? { expiresAt: new Date(dto.expiresAt) }
          : {}),
      },
    });
  }

  async cancel(userId: string, needId: string) {
    const need = await this.prisma.need.findUnique({
      where: { id: needId },
    });

    if (!need) {
      throw new NotFoundException('Need not found.');
    }

    await this.verifyOrganisationPermission(
      userId,
      need.organisationId,
    );

    if (
      need.status !== NeedStatus.ACTIVE &&
      need.status !== NeedStatus.PARTIALLY_FULFILLED
    ) {
      throw new ForbiddenException(
        'Only active or partially fulfilled needs can be cancelled.',
      );
    }

    return this.prisma.need.update({
      where: { id: needId },
      data: {
        status: NeedStatus.CANCELLED,
      },
    });
  }
}
