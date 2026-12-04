import { Injectable } from '@nestjs/common';
import { AddonEntity } from '../../domain/entities/catalog.entities';
import {
  AddonRepositoryPort,
  CreateAddonData,
  UpdateAddonData,
} from '../../domain/ports/addon.repository.port';
import { PrismaService } from './prisma.service';

@Injectable()
export class PrismaAddonRepository implements AddonRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  private mapAddon(row: {
    id: string;
    nombre: string;
    precio: { toString(): string };
    disponible: boolean;
    categoryLinks: Array<{ categoryId: string }>;
  }): AddonEntity {
    return {
      id: row.id,
      nombre: row.nombre,
      precio: Number(row.precio.toString()),
      disponible: row.disponible,
      categoryIds: row.categoryLinks.map((c) => c.categoryId),
    };
  }

  async findAll(): Promise<AddonEntity[]> {
    const rows = await this.prisma.addon.findMany({
      include: { categoryLinks: true },
      orderBy: { nombre: 'asc' },
    });
    return rows.map((r) => this.mapAddon(r));
  }

  async findById(id: string): Promise<AddonEntity | null> {
    const row = await this.prisma.addon.findUnique({
      where: { id },
      include: { categoryLinks: true },
    });
    return row ? this.mapAddon(row) : null;
  }

  async findByIds(ids: string[]): Promise<AddonEntity[]> {
    const rows = await this.prisma.addon.findMany({
      where: { id: { in: ids } },
      include: { categoryLinks: true },
    });
    return rows.map((r) => this.mapAddon(r));
  }

  async findByCategory(categoryId: string): Promise<AddonEntity[]> {
    const rows = await this.prisma.addon.findMany({
      where: {
        categoryLinks: {
          some: { categoryId },
        },
      },
      include: { categoryLinks: true },
      orderBy: { nombre: 'asc' },
    });
    return rows.map((r) => this.mapAddon(r));
  }

  async create(data: CreateAddonData): Promise<AddonEntity> {
    const row = await this.prisma.addon.create({
      data: {
        nombre: data.nombre,
        precio: data.precio,
        disponible: true,
        categoryLinks: {
          create: data.categoryIds.map((categoryId) => ({ categoryId })),
        },
      },
      include: { categoryLinks: true },
    });
    return this.mapAddon(row);
  }

  async update(id: string, data: UpdateAddonData): Promise<AddonEntity> {
    const row = await this.prisma.$transaction(async (tx) => {
      if (data.categoryIds) {
        await tx.addonCategory.deleteMany({ where: { addonId: id } });
      }
      return tx.addon.update({
        where: { id },
        data: {
          ...(data.nombre !== undefined ? { nombre: data.nombre } : {}),
          ...(data.precio !== undefined ? { precio: data.precio } : {}),
          ...(data.disponible !== undefined ? { disponible: data.disponible } : {}),
          ...(data.categoryIds
            ? {
                categoryLinks: {
                  create: data.categoryIds.map((categoryId) => ({ categoryId })),
                },
              }
            : {}),
        },
        include: { categoryLinks: true },
      });
    });
    return this.mapAddon(row);
  }

  async updateAvailability(id: string, disponible: boolean): Promise<AddonEntity> {
    const row = await this.prisma.addon.update({
      where: { id },
      data: { disponible },
      include: { categoryLinks: true },
    });
    return this.mapAddon(row);
  }
}
