import { Injectable } from '@nestjs/common';
import {
  PresentationEntity,
  ProductEntity,
} from '../../domain/entities/catalog.entities';
import {
  CreateProductData,
  ProductRepositoryPort,
  PublicProductsFilter,
  UpdateProductData,
} from '../../domain/ports/product.repository.port';
import { normalizeTextForSearch } from '../../domain/services/catalog-domain.service';
import { PrismaService } from './prisma.service';

@Injectable()
export class PrismaProductRepository implements ProductRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  private mapProduct(row: {
    id: string;
    categoryId: string;
    nombre: string;
    slug: string;
    descripcion: string | null;
    imagenUrl: string | null;
    etiqueta: string | null;
    destacado: boolean;
    disponible: boolean;
    eliminado: boolean;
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
      etiqueta: row.etiqueta,
      destacado: row.destacado,
      disponible: row.disponible,
      eliminado: row.eliminado,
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

  async findPublic(filter: PublicProductsFilter): Promise<ProductEntity[]> {
    const rows = await this.prisma.product.findMany({
      where: {
        disponible: true,
        eliminado: false,
        category: {
          activo: true,
          ...(filter.categorySlug ? { slug: filter.categorySlug } : {}),
        },
        ...(typeof filter.destacado === 'boolean'
          ? { destacado: filter.destacado }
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

    const mapped = rows.map((r) => this.mapProduct(r));
    if (!filter.search) {
      return mapped;
    }

    const q = normalizeTextForSearch(filter.search);
    return mapped.filter((p) => {
      const nameNorm = normalizeTextForSearch(p.nombre);
      const descNorm = normalizeTextForSearch(p.descripcion ?? '');
      return nameNorm.includes(q) || descNorm.includes(q);
    });
  }

  async findManageAll(): Promise<ProductEntity[]> {
    const rows = await this.prisma.product.findMany({
      where: { eliminado: false },
      include: { presentations: { orderBy: { orden: 'asc' } } },
      orderBy: { nombre: 'asc' },
    });
    return rows.map((r) => this.mapProduct(r));
  }

  async findById(id: string): Promise<ProductEntity | null> {
    const row = await this.prisma.product.findUnique({
      where: { id },
      include: { presentations: { orderBy: { orden: 'asc' } } },
    });
    return row ? this.mapProduct(row) : null;
  }

  async findBySlug(slug: string): Promise<ProductEntity | null> {
    const row = await this.prisma.product.findUnique({
      where: { slug },
      include: { presentations: { orderBy: { orden: 'asc' } } },
    });
    return row ? this.mapProduct(row) : null;
  }

  async create(data: CreateProductData): Promise<ProductEntity> {
    const row = await this.prisma.product.create({
      data: {
        categoryId: data.categoryId,
        nombre: data.nombre,
        slug: data.slug,
        descripcion: data.descripcion,
        imagenUrl: data.imagenUrl,
        etiqueta: data.etiqueta,
        destacado: data.destacado ?? false,
        disponible: true,
        eliminado: false,
        presentations: {
          create: data.presentations.map((p) => ({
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

  async update(id: string, data: UpdateProductData): Promise<ProductEntity> {
    const row = await this.prisma.$transaction(async (tx) => {
      if (data.presentations) {
        await tx.presentation.deleteMany({ where: { productId: id } });
      }

      return tx.product.update({
        where: { id },
        data: {
          ...(data.categoryId !== undefined ? { categoryId: data.categoryId } : {}),
          ...(data.nombre !== undefined ? { nombre: data.nombre } : {}),
          ...(data.slug !== undefined ? { slug: data.slug } : {}),
          ...(data.descripcion !== undefined ? { descripcion: data.descripcion } : {}),
          ...(data.imagenUrl !== undefined ? { imagenUrl: data.imagenUrl } : {}),
          ...(data.etiqueta !== undefined ? { etiqueta: data.etiqueta } : {}),
          ...(data.destacado !== undefined ? { destacado: data.destacado } : {}),
          ...(data.disponible !== undefined ? { disponible: data.disponible } : {}),
          ...(data.presentations
            ? {
                presentations: {
                  create: data.presentations.map((p) => ({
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
    });

    return this.mapProduct(row);
  }

  async updateAvailability(id: string, disponible: boolean): Promise<ProductEntity> {
    const row = await this.prisma.product.update({
      where: { id },
      data: { disponible },
      include: { presentations: { orderBy: { orden: 'asc' } } },
    });
    return this.mapProduct(row);
  }

  async softDelete(id: string): Promise<void> {
    await this.prisma.product.update({
      where: { id },
      data: { eliminado: true, disponible: false },
    });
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

  async updatePresentationAvailability(
    presentationId: string,
    disponible: boolean,
  ): Promise<PresentationEntity> {
    const row = await this.prisma.presentation.update({
      where: { id: presentationId },
      data: { disponible },
    });
    return {
      id: row.id,
      productId: row.productId,
      nombre: row.nombre,
      precio: Number(row.precio.toString()),
      orden: row.orden,
      disponible: row.disponible,
    };
  }
}
