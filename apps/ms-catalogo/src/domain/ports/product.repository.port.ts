import { PresentationEntity, ProductEntity } from '../entities/catalog.entities';

export const PRODUCT_REPOSITORY_PORT = Symbol('PRODUCT_REPOSITORY_PORT');

export interface PublicProductsFilter {
  categorySlug?: string;
  search?: string;
  destacado?: boolean;
}

export interface CreateProductData {
  categoryId: string;
  nombre: string;
  slug: string;
  descripcion?: string;
  imagenUrl?: string;
  etiqueta?: string;
  destacado?: boolean;
  presentations: Array<{ nombre: string; precio: number; orden: number }>;
}

export interface UpdateProductData {
  categoryId?: string;
  nombre?: string;
  slug?: string;
  descripcion?: string;
  imagenUrl?: string;
  etiqueta?: string;
  destacado?: boolean;
  disponible?: boolean;
  presentations?: Array<{ nombre: string; precio: number; orden: number }>;
}

export interface ProductRepositoryPort {
  findPublic(filter: PublicProductsFilter): Promise<ProductEntity[]>;
  findManageAll(): Promise<ProductEntity[]>;
  findById(id: string): Promise<ProductEntity | null>;
  findBySlug(slug: string): Promise<ProductEntity | null>;
  create(data: CreateProductData): Promise<ProductEntity>;
  update(id: string, data: UpdateProductData): Promise<ProductEntity>;
  updateAvailability(id: string, disponible: boolean): Promise<ProductEntity>;
  softDelete(id: string): Promise<void>;
  findPresentationWithProduct(
    presentationId: string,
  ): Promise<{ presentation: PresentationEntity; product: ProductEntity } | null>;
  updatePresentationAvailability(
    presentationId: string,
    disponible: boolean,
  ): Promise<PresentationEntity>;
}
