import {
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import {
  NeedStatus,
  OfferStatus,
  OrganisationRole,
  PartnershipStatus,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PartnershipsService } from './partnerships.service';

describe('PartnershipsService', () => {
  let service: PartnershipsService;

  const tx = {
    partnership: {
      aggregate: jest.fn(),
      create: jest.fn(),
    },
  };

  const prisma = {
    organisationMember: {
      findUnique: jest.fn(),
    },
    need: {
      findUnique: jest.fn(),
    },
    offer: {
      findUnique: jest.fn(),
    },
    partnership: {
      findUnique: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const need = {
    id: 'need-1',
    organisationId: 'school-1',
    status: NeedStatus.ACTIVE,
    expiresAt: null,
    category: 'Technology',
    unit: 'Units',
    quantity: 10,
  };

  const offer = {
    id: 'offer-1',
    organisationId: 'business-1',
    status: OfferStatus.ACTIVE,
    expiresAt: null,
    category: 'technology',
    unit: 'units',
    quantity: 8,
  };

  const dto = {
    offerId: 'offer-1',
    agreedQuantity: 5,
    message: 'Supporting digital learning.',
  };

  beforeEach(() => {
    jest.clearAllMocks();

    service = new PartnershipsService(
      prisma as unknown as PrismaService,
    );

    prisma.organisationMember.findUnique.mockResolvedValue({
      role: OrganisationRole.OWNER,
    });

    prisma.need.findUnique.mockResolvedValue({ ...need });
    prisma.offer.findUnique.mockResolvedValue({ ...offer });
    prisma.partnership.findUnique.mockResolvedValue(null);

    tx.partnership.aggregate.mockResolvedValue({
      _sum: { agreedQuantity: 0 },
    });

    prisma.$transaction.mockImplementation(
      async (callback: (transaction: typeof tx) => unknown) =>
        callback(tx),
    );
  });

  it('should reject a duplicate partnership request', async () => {
    prisma.partnership.findUnique.mockResolvedValue({
      id: 'existing-partnership',
    });

    await expect(
      service.create('user-1', 'need-1', 'school-1', dto),
    ).rejects.toThrow(ConflictException);

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('should reject a quantity exceeding the available need quantity', async () => {
    await expect(
      service.create('user-1', 'need-1', 'school-1', {
        ...dto,
        agreedQuantity: 11,
      }),
    ).rejects.toThrow(BadRequestException);

    expect(prisma.$transaction).toHaveBeenCalled();
  });

  it('should reject a quantity exceeding the available offer quantity', async () => {
    prisma.offer.findUnique.mockResolvedValue({
      ...offer,
      quantity: 4,
    });

    await expect(
      service.create('user-1', 'need-1', 'school-1', {
        ...dto,
        agreedQuantity: 5,
      }),
    ).rejects.toThrow(BadRequestException);

    expect(prisma.$transaction).toHaveBeenCalled();
  });
});
