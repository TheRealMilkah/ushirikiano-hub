import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  FundingOpportunityStatus,
  OrganisationRole,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateFundingOpportunityDto } from './dto/create-funding-opportunity.dto';
import { CreateAdminFundingOpportunityDto } from './dto/create-admin-funding-opportunity.dto';
import { UpdateFundingOpportunityDto } from './dto/update-funding-opportunity.dto';
import { FundingOpportunityQueryDto } from './dto/funding-opportunity-query.dto';

@Injectable()
export class FundingOpportunitiesService {
  constructor(private readonly prisma: PrismaService) {}

  private async verifyOrganisationPermission(
    userId: string,
    organisationId: string,
  ) {
    const membership = await this.prisma.organisationMember.findUnique({
      where: {
        organisationId_userId: { organisationId, userId },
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
        'Only organisation owners and administrators can manage funding opportunities.',
      );
    }

    return membership;
  }

  private validateAmounts(amountMin?: number | null, amountMax?: number | null) {
    if (
      amountMin !== undefined &&
      amountMin !== null &&
      amountMax !== undefined &&
      amountMax !== null &&
      amountMin > amountMax
    ) {
      throw new BadRequestException(
        'Minimum funding amount cannot exceed maximum funding amount.',
      );
    }
  }

  async create(
    userId: string,
    organisationId: string,
    dto: CreateFundingOpportunityDto,
  ) {
    await this.verifyOrganisationPermission(userId, organisationId);
    this.validateAmounts(dto.amountMin, dto.amountMax);

    return this.prisma.fundingOpportunity.create({
      data: {
        organisationId,
        title: dto.title,
        description: dto.description,
        fundingType: dto.fundingType,
        category: dto.category,
        amountMin: dto.amountMin,
        amountMax: dto.amountMax,
        currency: dto.currency || 'USD',
        country: dto.country,
        eligibility: dto.eligibility,
        applicationUrl: dto.applicationUrl,
        sourceUrl: dto.sourceUrl,
        deadline: dto.deadline ? new Date(dto.deadline) : undefined,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        status: FundingOpportunityStatus.DRAFT,
      },
      include: {
        organisation: {
          select: { id: true, name: true, country: true, verificationStatus: true },
        },
      },
    });
  }

  // Platform administrators can publish opportunities for any listed organisation.
  async createForAdmin(dto: CreateAdminFundingOpportunityDto) {
    const organisation = await this.prisma.organisation.findUnique({
      where: { id: dto.organisationId },
    });

    if (!organisation || !organisation.isDirectoryListed) {
      throw new NotFoundException(
        'The selected organisation does not exist in the public directory.',
      );
    }

    this.validateAmounts(dto.amountMin, dto.amountMax);

    return this.prisma.fundingOpportunity.create({
      data: {
        organisationId: dto.organisationId,
        title: dto.title,
        description: dto.description,
        fundingType: dto.fundingType,
        category: dto.category,
        amountMin: dto.amountMin,
        amountMax: dto.amountMax,
        currency: dto.currency || 'USD',
        country: dto.country,
        eligibility: dto.eligibility,
        applicationUrl: dto.applicationUrl,
        sourceUrl: dto.sourceUrl,
        deadline: dto.deadline ? new Date(dto.deadline) : undefined,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        status: dto.status,
      },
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
    });
  }

  // Admin view includes all statuses, including drafts and cancelled records.
  async findAllForAdmin() {
    return this.prisma.fundingOpportunity.findMany({
      orderBy: [{ createdAt: 'desc' }],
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
    });
  }

  async findAll(query: FundingOpportunityQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 12;

    const visibleStatuses: FundingOpportunityStatus[] = query.status
      ? [query.status]
      : [
          FundingOpportunityStatus.OPEN,
          FundingOpportunityStatus.UPCOMING,
        ];

    const where = {
      status: { in: visibleStatuses },
      ...(query.category
        ? { category: { equals: query.category, mode: 'insensitive' as const } }
        : {}),
      ...(query.country
        ? { country: { equals: query.country, mode: 'insensitive' as const } }
        : {}),
      ...(query.search
        ? {
            OR: [
              { title: { contains: query.search, mode: 'insensitive' as const } },
              { description: { contains: query.search, mode: 'insensitive' as const } },
              { category: { contains: query.search, mode: 'insensitive' as const } },
              { fundingType: { contains: query.search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.fundingOpportunity.findMany({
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
      this.prisma.fundingOpportunity.count({ where }),
    ]);

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const opportunity = await this.prisma.fundingOpportunity.findFirst({
      where: {
        id,
        status: {
          in: [
            FundingOpportunityStatus.OPEN,
            FundingOpportunityStatus.UPCOMING,
            FundingOpportunityStatus.CLOSED,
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
            verificationStatus: true,
            website: true,
          },
        },
      },
    });

    if (!opportunity) {
      throw new NotFoundException('Funding opportunity not found.');
    }

    return opportunity;
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateFundingOpportunityDto,
  ) {
    const opportunity = await this.prisma.fundingOpportunity.findUnique({
      where: { id },
    });

    if (!opportunity) {
      throw new NotFoundException('Funding opportunity not found.');
    }

    await this.verifyOrganisationPermission(userId, opportunity.organisationId);

    const minAmount = dto.amountMin ?? Number(opportunity.amountMin);
    const maxAmount = dto.amountMax ?? Number(opportunity.amountMax);

    if (
      dto.amountMin !== undefined &&
      (dto.amountMax !== undefined || opportunity.amountMax !== null) &&
      maxAmount !== null &&
      minAmount > maxAmount
    ) {
      throw new BadRequestException(
        'Minimum funding amount cannot exceed maximum funding amount.',
      );
    }

    return this.prisma.fundingOpportunity.update({
      where: { id },
      data: {
        ...dto,
        ...(dto.deadline !== undefined
          ? { deadline: dto.deadline ? new Date(dto.deadline) : null }
          : {}),
        ...(dto.startDate !== undefined
          ? { startDate: dto.startDate ? new Date(dto.startDate) : null }
          : {}),
      },
      include: {
        organisation: {
          select: { id: true, name: true, country: true, verificationStatus: true },
        },
      },
    });
  }

  async updateForAdmin(
    id: string,
    dto: UpdateFundingOpportunityDto,
  ) {
    const opportunity = await this.prisma.fundingOpportunity.findUnique({
      where: { id },
    });

    if (!opportunity) {
      throw new NotFoundException('Funding opportunity not found.');
    }

    const minAmount =
      dto.amountMin ?? (opportunity.amountMin === null
        ? null
        : Number(opportunity.amountMin));

    const maxAmount =
      dto.amountMax ?? (opportunity.amountMax === null
        ? null
        : Number(opportunity.amountMax));

    this.validateAmounts(minAmount, maxAmount);

    return this.prisma.fundingOpportunity.update({
      where: { id },
      data: {
        ...dto,
        ...(dto.deadline !== undefined
          ? { deadline: dto.deadline ? new Date(dto.deadline) : null }
          : {}),
        ...(dto.startDate !== undefined
          ? { startDate: dto.startDate ? new Date(dto.startDate) : null }
          : {}),
      },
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
    });
  }

}
