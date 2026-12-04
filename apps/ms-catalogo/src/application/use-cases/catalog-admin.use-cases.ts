import { DomainException } from '../../domain/exceptions/domain.exception';
import {
  CatalogRepositoryPort,
  CreateCategoryInput,
  CreateProductInput,
  UpdateProductInput,
} from '../../domain/ports/catalog.ports';

export class CatalogAdminUseCases {
  constructor(private readonly repo: CatalogRepositoryPort) {}

  listCategories() {
    return this.repo.findAllCategories();
  }

  createCategory(input: CreateCategoryInput) {
    return this.repo.createCategory(input);
  }

  async updateCategory(
    id: string,
    data: { nombre?: string; orden?: number; activo?: boolean },
  ) {
    const existing = await this.repo.findCategoryById(id);
    if (!existing) {
      throw new DomainException('NOT_FOUND', 'Categoría no encontrada');
    }
    if (data.activo === false) {
      const activeProducts = await this.repo.countActiveProductsByCategory(id);
      if (activeProducts > 0) {
        throw new DomainException(
          'CONFLICT',
          'No se puede desactivar una categoría con productos activos',
        );
      }
    }
    return this.repo.updateCategory(id, data);
  }

  listProducts() {
    return this.repo.findAllProducts();
  }

  async createProduct(input: CreateProductInput) {
    if (!input.presentations.length) {
      throw new DomainException(
        'BAD_REQUEST',
        'El producto debe tener al menos una presentación',
      );
    }
    for (const p of input.presentations) {
      if (p.precio <= 0) {
        throw new DomainException(
          'BAD_REQUEST',
          'El precio de cada presentación debe ser mayor a 0',
        );
      }
    }
    return this.repo.createProduct(input);
  }

  async updateProduct(id: string, input: UpdateProductInput) {
    const existing = await this.repo.findProductById(id);
    if (!existing) {
      throw new DomainException('NOT_FOUND', 'Producto no encontrado');
    }
    if (input.presentations) {
      for (const p of input.presentations) {
        if (p.precio <= 0) {
          throw new DomainException(
            'BAD_REQUEST',
            'El precio de cada presentación debe ser mayor a 0',
          );
        }
      }
    }
    return this.repo.updateProduct(id, input);
  }

  listAddons() {
    return this.repo.findAllAddons();
  }

  createAddon(input: { nombre: string; precio: number; categoryIds: string[] }) {
    if (input.precio < 0) {
      throw new DomainException('BAD_REQUEST', 'El precio del adicional no puede ser negativo');
    }
    return this.repo.createAddon(input);
  }

  updateAddon(
    id: string,
    data: { nombre?: string; precio?: number; disponible?: boolean },
  ) {
    if (data.precio !== undefined && data.precio < 0) {
      throw new DomainException('BAD_REQUEST', 'El precio del adicional no puede ser negativo');
    }
    return this.repo.updateAddon(id, data);
  }

  updateBusinessSettings(data: Record<string, unknown>) {
    return this.repo.updateBusinessSettings(data);
  }
}
