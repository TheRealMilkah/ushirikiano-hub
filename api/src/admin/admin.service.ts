import { Injectable } from '@nestjs/common';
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
}
