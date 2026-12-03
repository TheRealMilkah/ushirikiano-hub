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


  async getVerificationDocuments() {
    return this.prisma.verificationDocument.findMany({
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
          select: { id: true, name: true, country: true },
        },
        uploader: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
      orderBy: { uploadedAt: 'desc' },
    });
  }

  async reviewVerificationDocument(
    documentId: string,
    adminUserId: string,
    decision: 'APPROVED' | 'REJECTED' | 'REQUESTED_INFO',
    reviewNotes?: string,
  ) {
    const document = await this.prisma.verificationDocument.findUnique({
      where: { id: documentId },
    });

    if (!document) {
      throw new NotFoundException('Verification document not found.');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.verificationDocument.update({
        where: { id: documentId },
        data: {
          reviewStatus: decision,
          reviewNotes: reviewNotes?.trim() || null,
          reviewedById: adminUserId,
          reviewedAt: new Date(),
        },
        select: {
          id: true,
          organisationId: true,
          documentType: true,
          fileName: true,
          reviewStatus: true,
          reviewNotes: true,
          reviewedAt: true,
        },
      });


      return updated;
    });
  }

  async downloadVerificationDocument(documentId: string) {
    const document = await this.prisma.verificationDocument.findUnique({
      where: { id: documentId },
      select: {
        fileName: true,
        mimeType: true,
        fileData: true,
      },
    });

    if (!document || !document.fileData) {
      throw new NotFoundException('Verification file not found.');
    }

    return document;
  }

  async getUsers(
    search?: string,
    role?: 'USER' | 'ADMIN',
    status?: 'active' | 'inactive',
  ) {
    const q = search?.trim();

    return this.prisma.user.findMany({
      where: {
        ...(q ? {
          OR: [
            { firstName: { contains: q, mode: 'insensitive' as const } },
            { lastName: { contains: q, mode: 'insensitive' as const } },
            { email: { contains: q, mode: 'insensitive' as const } },
          ],
        } : {}),
        ...(role ? { platformRole: role } : {}),
        ...(status ? { isActive: status === 'active' } : {}),
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        platformRole: true,
        isActive: true,
        createdAt: true,
        _count: {
          select: { memberships: true },
        },
      },
    });
  }

  async getUserDetails(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        platformRole: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        memberships: {
          orderBy: { joinedAt: 'desc' },
          select: {
            id: true,
            role: true,
            joinedAt: true,
            organisation: {
              select: { id: true, name: true, type: true, country: true },
            },
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    return user;
  }

  async updateUserRole(
    userId: string,
    adminUserId: string,
    role: 'USER' | 'ADMIN',
  ) {
    if (userId === adminUserId) {
      throw new ConflictException('You cannot change your own administrator role.');
    }

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found.');
    }

    if (user.platformRole === 'ADMIN' && role === 'USER') {
      const adminCount = await this.prisma.user.count({
        where: { platformRole: 'ADMIN' },
      });
      if (adminCount <= 1) {
        throw new ConflictException('The last administrator cannot be demoted.');
      }
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: { platformRole: role },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        platformRole: true,
        isActive: true,
      },
    });
  }

  async updateUserStatus(
    userId: string,
    adminUserId: string,
    isActive: boolean,
  ) {
    if (userId === adminUserId && !isActive) {
      throw new ConflictException('You cannot deactivate your own account.');
    }

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found.');
    }

    if (user.platformRole === 'ADMIN' && !isActive) {
      const activeAdminCount = await this.prisma.user.count({
        where: { platformRole: 'ADMIN', isActive: true },
      });
      if (activeAdminCount <= 1) {
        throw new ConflictException('The last active administrator cannot be deactivated.');
      }
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: { isActive },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        platformRole: true,
        isActive: true,
      },
    });
  }

}
