import {
  AddonEntity,
  BusinessScheduleEntity,
  BusinessSettingsEntity,
  CategoryEntity,
  PresentationEntity,
  ProductEntity,
} from '../entities/catalog.entities';

export const CATALOG_REPOSITORY_PORT = Symbol('CATALOG_REPOSITORY_PORT');

export interface PublicMenuFilter {
  categorySlug?: string;
  search?: string;
  destacado?: boolean;
}

export interface CreateCategoryInput {
  nombre: string;
  slug: string;
  orden: number;
}

export interface CreateProductInput {
  categoryId: string;
  nombre: string;
  slug: string;
  descripcion?: string;
  imagenUrl?: string;
  destacado?: boolean;
  presentations: Array<{ nombre: string; precio: number; orden: number }>;
}

export interface UpdateProductInput {
  categoryId?: string;
  nombre?: string;
  descripcion?: string;
  imagenUrl?: string;
  destacado?: boolean;
  disponible?: boolean;
  presentations?: Array<{ nombre: string; precio: number; orden: number }>;
}

export interface CatalogRepositoryPort {
  findPublicCategories(): Promise<CategoryEntity[]>;
  findAllCategories(): Promise<CategoryEntity[]>;
  findCategoryById(id: string): Promise<CategoryEntity | null>;
  countActiveProductsByCategory(categoryId: string): Promise<number>;
  createCategory(input: CreateCategoryInput): Promise<CategoryEntity>;
  updateCategory(
    id: string,
    data: { nombre?: string; orden?: number; activo?: boolean },
  ): Promise<CategoryEntity>;

  findPublicProducts(filter: PublicMenuFilter): Promise<ProductEntity[]>;
  findAllProducts(): Promise<ProductEntity[]>;
  findProductById(id: string): Promise<ProductEntity | null>;
  createProduct(input: CreateProductInput): Promise<ProductEntity>;
  updateProduct(id: string, input: UpdateProductInput): Promise<ProductEntity>;

  findPresentationWithProduct(
    presentationId: string,
  ): Promise<{ presentation: PresentationEntity; product: ProductEntity } | null>;
  findAddonsByIds(ids: string[]): Promise<AddonEntity[]>;
  findAllAddons(): Promise<AddonEntity[]>;
  createAddon(input: {
    nombre: string;
    precio: number;
    categoryIds: string[];
  }): Promise<AddonEntity>;
  updateAddon(
    id: string,
    data: { nombre?: string; precio?: number; disponible?: boolean },
  ): Promise<AddonEntity>;

  getBusinessSettings(): Promise<BusinessSettingsEntity | null>;
  getSchedules(): Promise<BusinessScheduleEntity[]>;
  updateBusinessSettings(
    data: Partial<Omit<BusinessSettingsEntity, 'id'>>,
  ): Promise<BusinessSettingsEntity>;
}
