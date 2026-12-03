import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

import {
  OrganisationRole,
  OrganisationType,
  OrganisationClaimStatus,
  VerificationDocumentType,
  Prisma,
} from '@prisma/client';

import { randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrganisationDto } from './dto/create-organisation.dto';
import { UpdateOrganisationDto } from './dto/update-organisation.dto';
import { CreateClaimRequestDto } from './dto/create-claim-request.dto';

type DirectoryQuery = {
  search?: string;
  type?: string;
  country?: string;
  page?: string;
  limit?: string;
};

@Injectable()
export class OrganisationsService {
  constructor(private readonly prisma: PrismaService) {}

  async findDirectory(query: DirectoryQuery) {
    const page = this.parsePositiveInteger(query.page, 1, 'page');
    const limit = this.parsePositiveInteger(query.limit, 12, 'limit');

    if (limit > 50) {
      throw new BadRequestException('The maximum page size is 50.');
    }

    const where: Prisma.OrganisationWhereInput = {
      isDirectoryListed: true,
    };

    const search = query.search?.trim();
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (query.type?.trim()) {
      const type = query.type.trim().toUpperCase();

      if (!Object.values(OrganisationType).includes(type as OrganisationType)) {
        throw new BadRequestException('Invalid organisation type.');
      }

      where.type = type as OrganisationType;
    }

    if (query.country?.trim()) {
      where.country = {
        equals: query.country.trim(),
        mode: 'insensitive',
      };
    }

    const [organisations, total] = await this.prisma.$transaction([
      this.prisma.organisation.findMany({
        where,
        select: {
          id: true,
          name: true,
          type: true,
          description: true,
          website: true,
          country: true,
          county: true,
          verificationStatus: true,
          sourceUrl: true,
          _count: {
            select: { members: true },
          },
        },
        orderBy: { name: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.organisation.count({ where }),
    ]);

    return {
      data: organisations.map(({ _count, ...organisation }) => ({
        ...organisation,
        isClaimed: _count.members > 0,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findDirectoryProfile(organisationId: string) {
    const organisation = await this.prisma.organisation.findFirst({
      where: {
        id: organisationId,
        isDirectoryListed: true,
      },
      select: {
        id: true,
        name: true,
        type: true,
        description: true,
        website: true,
        country: true,
        county: true,
        verificationStatus: true,
        sourceUrl: true,
        createdAt: true,
        _count: {
          select: { members: true },
        },
      },
    });

    if (!organisation) {
      throw new NotFoundException('Directory organisation not found.');
    }

    const { _count, ...profile } = organisation;

    return {
      ...profile,
      isClaimed: _count.members > 0,
    };
  }

  private parsePositiveInteger(
    value: string | undefined,
    defaultValue: number,
    field: string,
  ): number {
    if (value === undefined || value.trim() === '') {
      return defaultValue;
    }

    const parsed = Number(value);

    if (!Number.isSafeInteger(parsed) || parsed < 1) {
      throw new BadRequestException(`${field} must be a positive integer.`);
    }

    return parsed;
  }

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
      include: { organisation: true },
      orderBy: { joinedAt: 'desc' },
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
      include: { organisation: true },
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

  async submitClaimRequest(
    userId: string,
    organisationId: string,
    dto: CreateClaimRequestDto,
  ) {
    const organisation = await this.prisma.organisation.findFirst({
      where: { id: organisationId, isDirectoryListed: true },
      select: { id: true, name: true },
    });

    if (!organisation) {
      throw new NotFoundException('Directory organisation not found.');
    }

    const membership = await this.prisma.organisationMember.findUnique({
      where: {
        organisationId_userId: { organisationId, userId },
      },
    });

    if (membership) {
      throw new ConflictException(
        'You already have access to this organisation.',
      );
    }

    const existing = await this.prisma.organisationClaimRequest.findUnique({
      where: {
        organisationId_userId: { organisationId, userId },
      },
    });

    if (existing?.status === OrganisationClaimStatus.PENDING) {
      throw new ConflictException('Your claim request is already under review.');
    }

    if (existing?.status === OrganisationClaimStatus.APPROVED) {
      throw new ConflictException('Your claim request has already been approved.');
    }

    const claim = existing
      ? await this.prisma.organisationClaimRequest.update({
          where: { id: existing.id },
          data: {
            fullName: dto.fullName.trim(),
            position: dto.position.trim(),
            workEmail: dto.workEmail.trim().toLowerCase(),
            explanation: dto.explanation.trim(),
            status: OrganisationClaimStatus.PENDING,
            reviewNotes: null,
            reviewedById: null,
            reviewedAt: null,
          },
        })
      : await this.prisma.organisationClaimRequest.create({
          data: {
            organisationId,
            userId,
            fullName: dto.fullName.trim(),
            position: dto.position.trim(),
            workEmail: dto.workEmail.trim().toLowerCase(),
            explanation: dto.explanation.trim(),
          },
        });

    return {
      message: 'Your organisation claim has been submitted for review.',
      claim,
    };
  }

  async uploadVerificationDocument(
    userId: string,
    organisationId: string,
    dto: import('./dto/upload-verification-document.dto').UploadVerificationDocumentDto,
  ) {
    const organisation = await this.prisma.organisation.findUnique({
      where: { id: organisationId },
      select: { id: true },
    });

    if (!organisation) {
      throw new NotFoundException('Organisation not found.');
    }

    const membership = await this.prisma.organisationMember.findUnique({
      where: {
        organisationId_userId: { organisationId, userId },
      },
    });

    const claim = await this.prisma.organisationClaimRequest.findUnique({
      where: {
        organisationId_userId: { organisationId, userId },
      },
    });

    if (!membership && (!claim || claim.status !== OrganisationClaimStatus.PENDING)) {
      throw new ForbiddenException(
        'Submit an organisation claim or obtain organisation access before uploading documents.',
      );
    }

    const fileBuffer = Buffer.from(dto.fileData, 'base64');

    if (!fileBuffer.length || fileBuffer.length > 5 * 1024 * 1024) {
      throw new BadRequestException('The document must be smaller than 5 MB.');
    }

    const document = await this.prisma.verificationDocument.create({
      data: {
        organisationId,
        uploadedById: userId,
        documentType: dto.documentType,
        fileName: dto.fileName.trim(),
        storagePath: `database:${randomUUID()}`,
        fileData: fileBuffer,
        mimeType: dto.mimeType,
        fileSizeBytes: fileBuffer.length,
      },
      select: {
        id: true,
        organisationId: true,
        documentType: true,
        fileName: true,
        mimeType: true,
        fileSizeBytes: true,
        reviewStatus: true,
        uploadedAt: true,
      },
    });

    return {
      message: 'Verification document submitted successfully.',
      document,
    };
  }

  async getMyVerificationSubmissions(userId: string) {
    const [claims, documents] = await this.prisma.$transaction([
      this.prisma.organisationClaimRequest.findMany({
        where: { userId },
        include: {
          organisation: {
            select: { id: true, name: true, verificationStatus: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.verificationDocument.findMany({
        where: { uploadedById: userId },
        select: {
          id: true,
          organisationId: true,
          documentType: true,
          fileName: true,
          mimeType: true,
          fileSizeBytes: true,
          reviewStatus: true,
          reviewNotes: true,
          uploadedAt: true,
          reviewedAt: true,
          organisation: {
            select: { id: true, name: true },
          },
        },
        orderBy: { uploadedAt: 'desc' },
      }),
    ]);

    return { claims, documents };
  }

  async getMyClaimRequest(userId: string, organisationId: string) {
    return this.prisma.organisationClaimRequest.findUnique({
      where: {
        organisationId_userId: { organisationId, userId },
      },
      select: {
        id: true,
        status: true,
        reviewNotes: true,
        createdAt: true,
        reviewedAt: true,
      },
    });
  }

}
