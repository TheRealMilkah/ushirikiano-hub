import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  NeedStatus,
  OfferStatus,
  OrganisationRole,
  PartnershipStatus,
  Prisma,
} from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { CreatePartnershipDto } from './dto/create-partnership.dto';

@Injectable()
export class PartnershipsService {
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
        'Only organisation owners and administrators can manage partnerships.',
      );
    }

    return membership;
  }

  async findForOrganisation(userId: string, organisationId: string) {
    await this.verifyOrganisationPermission(userId, organisationId);

    return this.prisma.partnership.findMany({
      where: {
        OR: [
          { need: { organisationId } },
          { offer: { organisationId } },
        ],
      },
      include: {
        need: {
          include: {
            organisation: {
              select: { id: true, name: true, country: true, verificationStatus: true },
            },
          },
        },
        offer: {
          include: {
            organisation: {
              select: { id: true, name: true, country: true, verificationStatus: true },
            },
          },
        },
        requestedByOrganisation: {
          select: { id: true, name: true, country: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(
    userId: string,
    needId: string,
    requestingOrganisationId: string,
    dto: CreatePartnershipDto,
  ) {
    await this.verifyOrganisationPermission(
      userId,
      requestingOrganisationId,
    );

    const need = await this.prisma.need.findUnique({
      where: { id: needId },
    });

    if (!need) {
      throw new NotFoundException('Need not found.');
    }

    if (need.organisationId !== requestingOrganisationId) {
      throw new ForbiddenException(
        'You can only create partnership requests for your organisation’s needs.',
      );
    }

    if (
      need.status !== NeedStatus.ACTIVE &&
      need.status !== NeedStatus.PARTIALLY_FULFILLED
    ) {
      throw new BadRequestException(
        'This need is not available for partnership requests.',
      );
    }

    if (need.expiresAt && need.expiresAt <= new Date()) {
      throw new BadRequestException('This need has expired.');
    }

    const offer = await this.prisma.offer.findUnique({
      where: { id: dto.offerId },
    });

    if (!offer) {
      throw new NotFoundException('Offer not found.');
    }

    if (offer.organisationId === requestingOrganisationId) {
      throw new BadRequestException(
        'You cannot create a partnership between needs and offers belonging to the same organisation.',
      );
    }

    if (
      offer.status !== OfferStatus.ACTIVE &&
      offer.status !== OfferStatus.PARTIALLY_USED
    ) {
      throw new BadRequestException(
        'This offer is not available for partnership requests.',
      );
    }

    if (offer.expiresAt && offer.expiresAt <= new Date()) {
      throw new BadRequestException('This offer has expired.');
    }

    if (
      need.category.trim().toLowerCase() !==
      offer.category.trim().toLowerCase()
    ) {
      throw new BadRequestException(
        'The need and offer categories must match.',
      );
    }

    if (
      need.unit.trim().toLowerCase() !==
      offer.unit.trim().toLowerCase()
    ) {
      throw new BadRequestException(
        'The need and offer units must match.',
      );
    }

    const existingPartnership =
      await this.prisma.partnership.findUnique({
        where: {
          needId_offerId: {
            needId,
            offerId: offer.id,
          },
        },
      });

    if (existingPartnership) {
      throw new ConflictException(
        'A partnership request already exists for this need and offer.',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const [needCommitments, offerCommitments] =
        await Promise.all([
          tx.partnership.aggregate({
            where: {
              needId,
              status: {
                in: [
                  PartnershipStatus.PENDING,
                  PartnershipStatus.ACCEPTED,
                  PartnershipStatus.COMPLETED,
                ],
              },
            },
            _sum: {
              agreedQuantity: true,
            },
          }),
          tx.partnership.aggregate({
            where: {
              offerId: offer.id,
              status: {
                in: [
                  PartnershipStatus.PENDING,
                  PartnershipStatus.ACCEPTED,
                  PartnershipStatus.COMPLETED,
                ],
              },
            },
            _sum: {
              agreedQuantity: true,
            },
          }),
        ]);

      const committedNeed = Number(
        needCommitments._sum.agreedQuantity ?? 0,
      );

      const committedOffer = Number(
        offerCommitments._sum.agreedQuantity ?? 0,
      );

      const availableNeed = Number(need.quantity) - committedNeed;
      const availableOffer = Number(offer.quantity) - committedOffer;

      if (dto.agreedQuantity > availableNeed) {
        throw new BadRequestException(
          `Requested quantity exceeds the need's available quantity of ${availableNeed} ${need.unit}.`,
        );
      }

      if (dto.agreedQuantity > availableOffer) {
        throw new BadRequestException(
          `Requested quantity exceeds the offer's available quantity of ${availableOffer} ${offer.unit}.`,
        );
      }

      return tx.partnership.create({
        data: {
          needId,
          offerId: offer.id,
          requestedById: userId,
          requestedByOrganisationId: requestingOrganisationId,
          agreedQuantity: new Prisma.Decimal(dto.agreedQuantity),
          message: dto.message,
        },
        include: {
          need: {
            select: {
              id: true,
              title: true,
              quantity: true,
              unit: true,
            },
          },
          offer: {
            select: {
              id: true,
              title: true,
              quantity: true,
              unit: true,
            },
          },
          requestedByOrganisation: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });
    });
  }

  async findAllForAdmin() {
    return this.prisma.partnership.findMany({
      include: {
        need: {
          include: {
            organisation: {
              select: { id: true, name: true, country: true },
            },
          },
        },
        offer: {
          include: {
            organisation: {
              select: { id: true, name: true, country: true },
            },
          },
        },
        requestedBy: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
        requestedByOrganisation: {
          select: { id: true, name: true, country: true },
        },
        fulfilments: {
          include: {
            recorder: {
              select: { id: true, firstName: true, lastName: true },
            },
            confirmer: {
              select: { id: true, firstName: true, lastName: true },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async respond(
    userId: string,
    partnershipId: string,
    response: PartnershipStatus,
  ) {
    const partnership = await this.prisma.partnership.findUnique({
      where: { id: partnershipId },
      include: {
        offer: {
          select: {
            organisationId: true,
          },
        },
      },
    });

    if (!partnership) {
      throw new NotFoundException('Partnership request not found.');
    }

    await this.verifyOrganisationPermission(
      userId,
      partnership.offer.organisationId,
    );

    if (partnership.status !== PartnershipStatus.PENDING) {
      throw new ConflictException(
        'Only pending partnership requests can be accepted or rejected.',
      );
    }

    const updated = await this.prisma.partnership.updateMany({
      where: {
        id: partnershipId,
        status: PartnershipStatus.PENDING,
      },
      data: {
        status: response,
        respondedAt: new Date(),
      },
    });

    if (updated.count === 0) {
      throw new ConflictException(
        'This partnership request has already been processed.',
      );
    }

    return this.prisma.partnership.findUnique({
      where: { id: partnershipId },
      include: {
        need: {
          select: {
            id: true,
            title: true,
          },
        },
        offer: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });
  }

  async accept(userId: string, partnershipId: string) {
    return this.respond(
      userId,
      partnershipId,
      PartnershipStatus.ACCEPTED,
    );
  }

  async reject(userId: string, partnershipId: string) {
    return this.respond(
      userId,
      partnershipId,
      PartnershipStatus.REJECTED,
    );
  }
}
