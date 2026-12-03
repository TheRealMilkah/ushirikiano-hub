import { Injectable, NotFoundException } from '@nestjs/common';
import { ResourceStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateResourceDto } from './dto/create-resource.dto';
import { UpdateResourceDto } from './dto/update-resource.dto';
import { ResourceQueryDto } from './dto/resource-query.dto';

@Injectable()
export class ResourcesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: ResourceQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 12;

    const where = {
      status: ResourceStatus.PUBLISHED,
      ...(query.type ? { type: query.type } : {}),
      ...(query.category
        ? { category: { contains: query.category, mode: 'insensitive' as const } }
        : {}),
      ...(query.country
        ? { country: { contains: query.country, mode: 'insensitive' as const } }
        : {}),
      ...(query.search
        ? {
            OR: [
              { title: { contains: query.search, mode: 'insensitive' as const } },
              { summary: { contains: query.search, mode: 'insensitive' as const } },
              { description: { contains: query.search, mode: 'insensitive' as const } },
              { publisher: { contains: query.search, mode: 'insensitive' as const } },
              { category: { contains: query.search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.resource.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [{ publicationDate: 'desc' }, { createdAt: 'desc' }],
      }),
      this.prisma.resource.count({ where }),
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
    const resource = await this.prisma.resource.findFirst({
      where: { id, status: ResourceStatus.PUBLISHED },
    });

    if (!resource) throw new NotFoundException('Resource not found.');
    return resource;
  }

  async findAllForAdmin() {
    return this.prisma.resource.findMany({
      orderBy: [{ updatedAt: 'desc' }],
    });
  }

  async create(dto: CreateResourceDto) {
    return this.prisma.resource.create({
      data: {
        ...dto,
        publicationDate: dto.publicationDate
          ? new Date(dto.publicationDate)
          : undefined,
        status: dto.status ?? ResourceStatus.DRAFT,
      },
    });
  }

  async update(id: string, dto: UpdateResourceDto) {
    const existing = await this.prisma.resource.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Resource not found.');

    return this.prisma.resource.update({
      where: { id },
      data: {
        ...dto,
        ...(dto.publicationDate !== undefined
          ? { publicationDate: dto.publicationDate
              ? new Date(dto.publicationDate)
              : null }
          : {}),
      },
    });
  }

  async remove(id: string) {
    const existing = await this.prisma.resource.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Resource not found.');

    return this.prisma.resource.delete({ where: { id } });
  }
}
