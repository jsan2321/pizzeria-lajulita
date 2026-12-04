import { DomainException } from '../../domain/exceptions/domain.exception';
import { AddonRepositoryPort } from '../../domain/ports/addon.repository.port';
import { CategoryRepositoryPort } from '../../domain/ports/category.repository.port';
import { ProductRepositoryPort } from '../../domain/ports/product.repository.port';

export class CatalogManageUseCases {
  constructor(
    private readonly categoriesRepo: CategoryRepositoryPort,
    private readonly productsRepo: ProductRepositoryPort,
    private readonly addonsRepo: AddonRepositoryPort,
  ) {}

  async listManageAll() {
    const [categories, products, addons] = await Promise.all([
      this.categoriesRepo.findAll(),
      this.productsRepo.findManageAll(),
      this.addonsRepo.findAll(),
    ]);
    return { categories, products, addons };
  }

  async toggleProductAvailability(id: string, disponible: boolean) {
    const existing = await this.productsRepo.findById(id);
    if (!existing || existing.eliminado) {
      throw new DomainException('NOT_FOUND', 'Producto no encontrado.', 'PRODUCT_NOT_FOUND');
    }
    return this.productsRepo.updateAvailability(id, disponible);
  }

  async togglePresentationAvailability(presentationId: string, disponible: boolean) {
    const found = await this.productsRepo.findPresentationWithProduct(presentationId);
    if (!found || found.product.eliminado) {
      throw new DomainException(
        'NOT_FOUND',
        'Presentación no encontrada.',
        'PRESENTATION_NOT_FOUND',
      );
    }
    return this.productsRepo.updatePresentationAvailability(presentationId, disponible);
  }

  async toggleAddonAvailability(id: string, disponible: boolean) {
    const existing = await this.addonsRepo.findById(id);
    if (!existing) {
      throw new DomainException('NOT_FOUND', 'Adicional no encontrado.', 'ADDON_NOT_FOUND');
    }
    return this.addonsRepo.updateAvailability(id, disponible);
  }
}
