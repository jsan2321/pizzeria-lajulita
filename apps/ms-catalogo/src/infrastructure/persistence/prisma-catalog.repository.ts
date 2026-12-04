import { Injectable } from '@nestjs/common';
import {
  AddonEntity,
  BusinessScheduleEntity,
  BusinessSettingsEntity,
  CategoryEntity,
  PresentationEntity,
  ProductEntity,
} from '../../domain/entities/catalog.entities';
import {
  CatalogRepositoryPort,
  CreateCategoryInput,
  CreateProductInput,
  PublicMenuFilter,
  UpdateProductInput,
} from '../../domain/ports/catalog.ports';
import { PrismaService } from './prisma.service';

@Injectable()
export class PrismaCatalogRepository implements CatalogRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  private mapProduct(row: {
    id: string;
    categoryId: string;
    nombre: string;
    slug: string;
    descripcion: string | null;
    imagenUrl: string | null;
    destacado: boolean;
    disponible: boolean;
    presentations: Array<{
      id: string;
      productId: string;
      nombre: string;
      precio: { toString(): string };
      orden: number;
      disponible: boolean;
    }>;
  }): ProductEntity {
    return {
      id: row.id,
      categoryId: row.categoryId,
      nombre: row.nombre,
      slug: row.slug,
      descripcion: row.descripcion,
      imagenUrl: row.imagenUrl,
      destacado: row.destacado,
      disponible: row.disponible,
      presentations: row.presentations.map((p) => ({
        id: p.id,
        productId: p.productId,
        nombre: p.nombre,
        precio: Number(p.precio.toString()),
        orden: p.orden,
        disponible: p.disponible,
      })),
    };
  }

  async findPublicCategories(): Promise<CategoryEntity[]> {
    return this.prisma.category.findMany({
      where: { activo: true },
      orderBy: { orden: 'asc' },
    });
  }

  async findAllCategories(): Promise<CategoryEntity[]> {
    return this.prisma.category.findMany({ orderBy: { orden: 'asc' } });
  }

  async findCategoryById(id: string): Promise<CategoryEntity | null> {
    return this.prisma.category.findUnique({ where: { id } });
  }

  async countActiveProductsByCategory(categoryId: string): Promise<number> {
    return this.prisma.product.count({
      where: { categoryId, disponible: true },
    });
  }

  async createCategory(input: CreateCategoryInput): Promise<CategoryEntity> {
    return this.prisma.category.create({
      data: {
        nombre: input.nombre,
        slug: input.slug,
        orden: input.orden,
        activo: true,
      },
    });
  }

  async updateCategory(
    id: string,
    data: { nombre?: string; orden?: number; activo?: boolean },
  ): Promise<CategoryEntity> {
    return this.prisma.category.update({
      where: { id },
      data,
    });
  }

  async findPublicProducts(filter: PublicMenuFilter): Promise<ProductEntity[]> {
    const rows = await this.prisma.product.findMany({
      where: {
        disponible: true,
        category: {
          activo: true,
          ...(filter.categorySlug ? { slug: filter.categorySlug } : {}),
        },
        ...(typeof filter.destacado === 'boolean'
          ? { destacado: filter.destacado }
          : {}),
        ...(filter.search
          ? {
              OR: [
                { nombre: { contains: filter.search, mode: 'insensitive' } },
                { descripcion: { contains: filter.search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        presentations: {
          where: { disponible: true },
          orderBy: { orden: 'asc' },
        },
      },
      orderBy: [{ destacado: 'desc' }, { nombre: 'asc' }],
    });
    return rows.map((r) => this.mapProduct(r));
  }

  async findAllProducts(): Promise<ProductEntity[]> {
    const rows = await this.prisma.product.findMany({
      include: { presentations: { orderBy: { orden: 'asc' } } },
      orderBy: { nombre: 'asc' },
    });
    return rows.map((r) => this.mapProduct(r));
  }

  async findProductById(id: string): Promise<ProductEntity | null> {
    const row = await this.prisma.product.findUnique({
      where: { id },
      include: { presentations: { orderBy: { orden: 'asc' } } },
    });
    return row ? this.mapProduct(row) : null;
  }

  async createProduct(input: CreateProductInput): Promise<ProductEntity> {
    const row = await this.prisma.product.create({
      data: {
        categoryId: input.categoryId,
        nombre: input.nombre,
        slug: input.slug,
        descripcion: input.descripcion,
        imagenUrl: input.imagenUrl,
        destacado: input.destacado ?? false,
        disponible: true,
        presentations: {
          create: input.presentations.map((p) => ({
            nombre: p.nombre,
            precio: p.precio,
            orden: p.orden,
            disponible: true,
          })),
        },
      },
      include: { presentations: { orderBy: { orden: 'asc' } } },
    });
    return this.mapProduct(row);
  }

  async updateProduct(id: string, input: UpdateProductInput): Promise<ProductEntity> {
    if (input.presentations) {
      await this.prisma.presentation.deleteMany({ where: { productId: id } });
    }

    const row = await this.prisma.product.update({
      where: { id },
      data: {
        ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
        ...(input.nombre !== undefined ? { nombre: input.nombre } : {}),
        ...(input.descripcion !== undefined ? { descripcion: input.descripcion } : {}),
        ...(input.imagenUrl !== undefined ? { imagenUrl: input.imagenUrl } : {}),
        ...(input.destacado !== undefined ? { destacado: input.destacado } : {}),
        ...(input.disponible !== undefined ? { disponible: input.disponible } : {}),
        ...(input.presentations
          ? {
              presentations: {
                create: input.presentations.map((p) => ({
                  nombre: p.nombre,
                  precio: p.precio,
                  orden: p.orden,
                  disponible: true,
                })),
              },
            }
          : {}),
      },
      include: { presentations: { orderBy: { orden: 'asc' } } },
    });
    return this.mapProduct(row);
  }

  async findPresentationWithProduct(
    presentationId: string,
  ): Promise<{ presentation: PresentationEntity; product: ProductEntity } | null> {
    const row = await this.prisma.presentation.findUnique({
      where: { id: presentationId },
      include: {
        product: {
          include: { presentations: { orderBy: { orden: 'asc' } } },
        },
      },
    });
    if (!row) return null;

    return {
      presentation: {
        id: row.id,
        productId: row.productId,
        nombre: row.nombre,
        precio: Number(row.precio.toString()),
        orden: row.orden,
        disponible: row.disponible,
      },
      product: this.mapProduct(row.product),
    };
  }

  async findAddonsByIds(ids: string[]): Promise<AddonEntity[]> {
    const rows = await this.prisma.addon.findMany({
      where: { id: { in: ids } },
      include: { categoryLinks: true },
    });
    return rows.map((r) => ({
      id: r.id,
      nombre: r.nombre,
      precio: Number(r.precio.toString()),
      disponible: r.disponible,
      categoryIds: r.categoryLinks.map((c) => c.categoryId),
    }));
  }

  async findAllAddons(): Promise<AddonEntity[]> {
    const rows = await this.prisma.addon.findMany({
      include: { categoryLinks: true },
      orderBy: { nombre: 'asc' },
    });
    return rows.map((r) => ({
      id: r.id,
      nombre: r.nombre,
      precio: Number(r.precio.toString()),
      disponible: r.disponible,
      categoryIds: r.categoryLinks.map((c) => c.categoryId),
    }));
  }

  async createAddon(input: {
    nombre: string;
    precio: number;
    categoryIds: string[];
  }): Promise<AddonEntity> {
    const row = await this.prisma.addon.create({
      data: {
        nombre: input.nombre,
        precio: input.precio,
        disponible: true,
        categoryLinks: {
          create: input.categoryIds.map((categoryId) => ({ categoryId })),
        },
      },
      include: { categoryLinks: true },
    });
    return {
      id: row.id,
      nombre: row.nombre,
      precio: Number(row.precio.toString()),
      disponible: row.disponible,
      categoryIds: row.categoryLinks.map((c) => c.categoryId),
    };
  }

  async updateAddon(
    id: string,
    data: { nombre?: string; precio?: number; disponible?: boolean },
  ): Promise<AddonEntity> {
    const row = await this.prisma.addon.update({
      where: { id },
      data,
      include: { categoryLinks: true },
    });
    return {
      id: row.id,
      nombre: row.nombre,
      precio: Number(row.precio.toString()),
      disponible: row.disponible,
      categoryIds: row.categoryLinks.map((c) => c.categoryId),
    };
  }

  async getBusinessSettings(): Promise<BusinessSettingsEntity | null> {
    const row = await this.prisma.businessSettings.findUnique({
      where: { id: 'default' },
    });
    if (!row) return null;
    return {
      ...row,
      deliveryFee: Number(row.deliveryFee.toString()),
    };
  }

  async getSchedules(): Promise<BusinessScheduleEntity[]> {
    return this.prisma.businessSchedule.findMany({
      orderBy: { diaSemana: 'asc' },
    });
  }

  async updateBusinessSettings(
    data: Partial<Omit<BusinessSettingsEntity, 'id'>>,
  ): Promise<BusinessSettingsEntity> {
    const row = await this.prisma.businessSettings.update({
      where: { id: 'default' },
      data,
    });
    return {
      ...row,
      deliveryFee: Number(row.deliveryFee.toString()),
    };
  }
}
