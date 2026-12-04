import { CategoryEntity } from '../entities/catalog.entities';

export const CATEGORY_REPOSITORY_PORT = Symbol('CATEGORY_REPOSITORY_PORT');

export interface CreateCategoryData {
  nombre: string;
  slug: string;
  orden: number;
}

export interface UpdateCategoryData {
  nombre?: string;
  slug?: string;
  orden?: number;
  activo?: boolean;
}

export interface CategoryRepositoryPort {
  findActive(): Promise<CategoryEntity[]>;
  findAll(): Promise<CategoryEntity[]>;
  findById(id: string): Promise<CategoryEntity | null>;
  findBySlug(slug: string): Promise<CategoryEntity | null>;
  countAvailableProducts(categoryId: string): Promise<number>;
  create(data: CreateCategoryData): Promise<CategoryEntity>;
  update(id: string, data: UpdateCategoryData): Promise<CategoryEntity>;
}
