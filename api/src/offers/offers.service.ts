import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  OfferStatus,
  OrganisationRole,
  PartnershipStatus,
} from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { CreateOfferDto } from './dto/create-offer.dto';
import { UpdateOfferDto } from './dto/update-offer.dto';

@Injectable()
export class OffersService {
  constructor(private readonly prisma: PrismaService) {}

  private async verifyOrganisationPermission(
    userId: string,
    organisationId: string,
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
        'You do not have permission to manage this organisation.',
      );
    }

    return membership;
  }

  async create(
    userId: string,
    organisationId: string,
    dto: CreateOfferDto,
  ) {
    await this.verifyOrganisationPermission(userId, organisationId);

    return this.prisma.offer.create({
      data: {
        organisationId,
        title: dto.title,
        description: dto.description,
        category: dto.category,
        quantity: dto.quantity,
        unit: dto.unit,
        expiresAt: dto.expiresAt
          ? new Date(dto.expiresAt)
          : undefined,
      },
    });
  }

  async findAll(organisationId?: string) {
    return this.prisma.offer.findMany({
      where: {
        ...(organisationId ? { organisationId } : {}),
        status: {
          in: [
            OfferStatus.ACTIVE,
            OfferStatus.PARTIALLY_USED,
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

  async findOne(offerId: string) {
    const offer = await this.prisma.offer.findUnique({
      where: { id: offerId },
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

    if (!offer) {
      throw new NotFoundException('Offer not found.');
    }

    return offer;
  }

  async update(
    userId: string,
    offerId: string,
    dto: UpdateOfferDto,
  ) {
    const offer = await this.prisma.offer.findUnique({
      where: { id: offerId },
    });

    if (!offer) {
      throw new NotFoundException('Offer not found.');
    }

    await this.verifyOrganisationPermission(
      userId,
      offer.organisationId,
    );

    if (
      offer.status !== OfferStatus.ACTIVE &&
      offer.status !== OfferStatus.PARTIALLY_USED
    ) {
      throw new ForbiddenException(
        'Only active or partially used offers can be updated.',
      );
    }

    if (dto.quantity !== undefined) {
      const committed = await this.prisma.partnership.aggregate({
        where: {
          offerId,
          status: {
            in: [
              PartnershipStatus.PENDING,
              PartnershipStatus.ACCEPTED,
            ],
          },
        },
        _sum: {
          agreedQuantity: true,
        },
      });

      const committedQuantity = Number(
        committed._sum.agreedQuantity ?? 0,
      );

      if (dto.quantity < committedQuantity) {
        throw new ForbiddenException(
          `Quantity cannot be lower than the ${committedQuantity} units already committed to partnerships.`,
        );
      }
    }

    return this.prisma.offer.update({
      where: { id: offerId },
      data: {
        ...dto,
        ...(dto.expiresAt !== undefined
          ? { expiresAt: new Date(dto.expiresAt) }
          : {}),
      },
    });
  }

  async cancel(userId: string, offerId: string) {
    const offer = await this.prisma.offer.findUnique({
      where: { id: offerId },
    });

    if (!offer) {
      throw new NotFoundException('Offer not found.');
    }

    await this.verifyOrganisationPermission(
      userId,
      offer.organisationId,
    );

    if (
      offer.status !== OfferStatus.ACTIVE &&
      offer.status !== OfferStatus.PARTIALLY_USED
    ) {
      throw new ForbiddenException(
        'Only active or partially used offers can be cancelled.',
      );
    }

    const activePartnerships = await this.prisma.partnership.count({
      where: {
        offerId,
        status: {
          in: [
            PartnershipStatus.PENDING,
            PartnershipStatus.ACCEPTED,
          ],
        },
      },
    });

    if (activePartnerships > 0) {
      throw new ForbiddenException(
        'This offer has pending or accepted partnerships. Resolve them before cancelling the offer.',
      );
    }

    return this.prisma.offer.update({
      where: { id: offerId },
      data: {
        status: OfferStatus.CANCELLED,
      },
    });
  }
}
