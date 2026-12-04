import { Injectable } from '@nestjs/common';
import { CategoryEntity } from '../../domain/entities/catalog.entities';
import {
  CategoryRepositoryPort,
  CreateCategoryData,
  UpdateCategoryData,
} from '../../domain/ports/category.repository.port';
import { PrismaService } from './prisma.service';

@Injectable()
export class PrismaCategoryRepository implements CategoryRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  findActive(): Promise<CategoryEntity[]> {
    return this.prisma.category.findMany({
      where: { activo: true },
      orderBy: { orden: 'asc' },
    });
  }

  findAll(): Promise<CategoryEntity[]> {
    return this.prisma.category.findMany({
      orderBy: { orden: 'asc' },
    });
  }

  findById(id: string): Promise<CategoryEntity | null> {
    return this.prisma.category.findUnique({ where: { id } });
  }

  findBySlug(slug: string): Promise<CategoryEntity | null> {
    return this.prisma.category.findUnique({ where: { slug } });
  }

  countAvailableProducts(categoryId: string): Promise<number> {
    return this.prisma.product.count({
      where: { categoryId, disponible: true, eliminado: false },
    });
  }

  create(data: CreateCategoryData): Promise<CategoryEntity> {
    return this.prisma.category.create({
      data: {
        nombre: data.nombre,
        slug: data.slug,
        orden: data.orden,
        activo: true,
      },
    });
  }

  update(id: string, data: UpdateCategoryData): Promise<CategoryEntity> {
    return this.prisma.category.update({
      where: { id },
      data,
    });
  }
}
