import { AddonEntity } from '../entities/catalog.entities';

export const ADDON_REPOSITORY_PORT = Symbol('ADDON_REPOSITORY_PORT');

export interface CreateAddonData {
  nombre: string;
  precio: number;
  categoryIds: string[];
}

export interface UpdateAddonData {
  nombre?: string;
  precio?: number;
  disponible?: boolean;
  categoryIds?: string[];
}

export interface AddonRepositoryPort {
  findAll(): Promise<AddonEntity[]>;
  findById(id: string): Promise<AddonEntity | null>;
  findByIds(ids: string[]): Promise<AddonEntity[]>;
  findByCategory(categoryId: string): Promise<AddonEntity[]>;
  create(data: CreateAddonData): Promise<AddonEntity>;
  update(id: string, data: UpdateAddonData): Promise<AddonEntity>;
  updateAvailability(id: string, disponible: boolean): Promise<AddonEntity>;
}
