import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OrganisationRole, TenderStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTenderDto } from './dto/create-tender.dto';
import { UpdateTenderDto } from './dto/update-tender.dto';
import { TenderQueryDto } from './dto/tender-query.dto';

@Injectable()
export class TendersService {
  constructor(private readonly prisma: PrismaService) {}

  private async verifyOrganisationPermission(userId: string, organisationId: string) {
    const membership = await this.prisma.organisationMember.findUnique({
      where: { organisationId_userId: { organisationId, userId } },
    });

    if (!membership) {
      throw new NotFoundException('Organisation not found or you are not a member.');
    }

    if (
      membership.role !== OrganisationRole.OWNER &&
      membership.role !== OrganisationRole.ADMIN
    ) {
      throw new ForbiddenException(
        'Only organisation owners and administrators can manage tenders.',
      );
    }
  }

  async create(userId: string, organisationId: string, dto: CreateTenderDto) {
    await this.verifyOrganisationPermission(userId, organisationId);

    return this.prisma.tender.create({
      data: {
        ...dto,
        organisationId,
        currency: dto.currency || 'USD',
        estimatedValue: dto.estimatedValue,
        issueDate: dto.issueDate ? new Date(dto.issueDate) : undefined,
        deadline: dto.deadline ? new Date(dto.deadline) : undefined,
        status: TenderStatus.DRAFT,
      },
      include: {
        organisation: {
          select: { id: true, name: true, country: true, verificationStatus: true },
        },
      },
    });
  }

  async findAll(query: TenderQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 12;

    const where = {
      status: { in: [TenderStatus.OPEN, TenderStatus.UPCOMING] },
      ...(query.category
        ? { category: { equals: query.category, mode: 'insensitive' as const } }
        : {}),
      ...(query.country
        ? { country: { equals: query.country, mode: 'insensitive' as const } }
        : {}),
      ...(query.procurementType
        ? { procurementType: { equals: query.procurementType, mode: 'insensitive' as const } }
        : {}),
      ...(query.search
        ? {
            OR: [
              { title: { contains: query.search, mode: 'insensitive' as const } },
              { description: { contains: query.search, mode: 'insensitive' as const } },
              { category: { contains: query.search, mode: 'insensitive' as const } },
              { procurementType: { contains: query.search, mode: 'insensitive' as const } },
              { referenceNumber: { contains: query.search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.tender.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [{ deadline: 'asc' }, { createdAt: 'desc' }],
        include: {
          organisation: {
            select: {
              id: true,
              name: true,
              type: true,
              country: true,
              verificationStatus: true,
            },
          },
        },
      }),
      this.prisma.tender.count({ where }),
    ]);

    return {
      data,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const tender = await this.prisma.tender.findFirst({
      where: {
        id,
        status: { in: [TenderStatus.OPEN, TenderStatus.UPCOMING] },
      },
      include: {
        organisation: {
          select: {
            id: true,
            name: true,
            type: true,
            country: true,
            verificationStatus: true,
            website: true,
          },
        },
      },
    });

    if (!tender) throw new NotFoundException('Tender not found.');
    return tender;
  }

  async update(userId: string, id: string, dto: UpdateTenderDto) {
    const tender = await this.prisma.tender.findUnique({ where: { id } });
    if (!tender) throw new NotFoundException('Tender not found.');

    await this.verifyOrganisationPermission(userId, tender.organisationId);

    return this.prisma.tender.update({
      where: { id },
      data: {
        ...dto,
        ...(dto.issueDate !== undefined
          ? { issueDate: dto.issueDate ? new Date(dto.issueDate) : null }
          : {}),
        ...(dto.deadline !== undefined
          ? { deadline: dto.deadline ? new Date(dto.deadline) : null }
          : {}),
      },
      include: {
        organisation: {
          select: { id: true, name: true, country: true, verificationStatus: true },
        },
      },
    });
  }
}
