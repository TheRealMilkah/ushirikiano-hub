import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboard() {
    const [
      totalUsers,
      totalOrganisations,
      totalNeeds,
      totalOffers,
      totalPartnerships,
      pendingPartnerships,
      unverifiedOrganisations,
      totalVerificationDocuments,
      recentUsers,
      recentOrganisations,
      recentPartnerships,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.organisation.count(),
      this.prisma.need.count(),
      this.prisma.offer.count(),
      this.prisma.partnership.count(),
      this.prisma.partnership.count({
        where: { status: 'PENDING' },
      }),
      this.prisma.organisation.count({
        where: { verificationStatus: 'UNVERIFIED' },
      }),
      this.prisma.verificationDocument.count(),

      this.prisma.user.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          platformRole: true,
          createdAt: true,
        },
      }),

      this.prisma.organisation.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          type: true,
          country: true,
          verificationStatus: true,
          createdAt: true,
        },
      }),

      this.prisma.partnership.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          status: true,
          createdAt: true,
          need: {
            select: { title: true },
          },
          offer: {
            select: { title: true },
          },
          requestedByOrganisation: {
            select: { name: true },
          },
        },
      }),
    ]);

    return {
      summary: {
        totalUsers,
        totalOrganisations,
        totalNeeds,
        totalOffers,
        totalPartnerships,
        pendingPartnerships,
        unverifiedOrganisations,
        totalVerificationDocuments,
      },
      recentUsers,
      recentOrganisations,
      recentPartnerships,
    };
  }

  async getClaimRequests() {
    return this.prisma.organisationClaimRequest.findMany({
      orderBy: { createdAt: 'asc' },
      include: {
        organisation: {
          select: { id: true, name: true, type: true, country: true },
        },
        requester: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });
  }

  async reviewClaimRequest(
    claimId: string,
    adminUserId: string,
    decision: 'APPROVED' | 'REJECTED',
    reviewNotes?: string,
  ) {
    const claim = await this.prisma.organisationClaimRequest.findUnique({
      where: { id: claimId },
    });

    if (!claim) {
      throw new NotFoundException(
        'Claim request not found.',
      );
    }

    if (claim.status !== 'PENDING') {
      throw new ConflictException(
        'This claim request has already been reviewed.',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      if (decision === 'APPROVED') {
        const existingMembership = await tx.organisationMember.findUnique({
          where: {
            organisationId_userId: {
              organisationId: claim.organisationId,
              userId: claim.userId,
            },
          },
        });

        if (!existingMembership) {
          await tx.organisationMember.create({
            data: {
              organisationId: claim.organisationId,
              userId: claim.userId,
              role: 'OWNER',
            },
          });
        }
      }

      return tx.organisationClaimRequest.update({
        where: { id: claimId },
        data: {
          status: decision,
          reviewNotes: reviewNotes?.trim() || null,
          reviewedById: adminUserId,
          reviewedAt: new Date(),
        },
        include: {
          organisation: {
            select: { id: true, name: true },
          },
          requester: {
            select: { firstName: true, lastName: true, email: true },
          },
        },
      });
    });
  }

}
