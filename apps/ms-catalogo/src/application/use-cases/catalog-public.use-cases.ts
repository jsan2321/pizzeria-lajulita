import { DomainException } from '../../domain/exceptions/domain.exception';
import { AddonRepositoryPort } from '../../domain/ports/addon.repository.port';
import { BusinessRepositoryPort } from '../../domain/ports/business.repository.port';
import { CategoryRepositoryPort } from '../../domain/ports/category.repository.port';
import {
  ProductRepositoryPort,
  PublicProductsFilter,
} from '../../domain/ports/product.repository.port';
import {
  computeMinPrice,
  isBusinessOpenNow,
  normalizeTextForSearch,
} from '../../domain/services/catalog-domain.service';

export class CatalogPublicUseCases {
  constructor(
    private readonly categoriesRepo: CategoryRepositoryPort,
    private readonly productsRepo: ProductRepositoryPort,
    private readonly addonsRepo: AddonRepositoryPort,
    private readonly businessRepo: BusinessRepositoryPort,
  ) {}

  async listCategories() {
    return this.categoriesRepo.findActive();
  }

  async listProducts(filter: PublicProductsFilter) {
    const normalizedSearch = filter.search
      ? normalizeTextForSearch(filter.search)
      : undefined;

    const products = await this.productsRepo.findPublic({
      categorySlug: filter.categorySlug,
      search: normalizedSearch,
      destacado: filter.destacado,
    });

    return products.map((product) => ({
      ...product,
      precioDesde: computeMinPrice(product),
    }));
  }

  async getProductDetail(id: string) {
    const product = await this.productsRepo.findById(id);
    if (!product || product.eliminado || !product.disponible) {
      throw new DomainException(
        'NOT_FOUND',
        'Producto no encontrado o no disponible.',
        'PRODUCT_NOT_FOUND',
      );
    }

    const addons = await this.addonsRepo.findByCategory(product.categoryId);
    return {
      ...product,
      precioDesde: computeMinPrice(product),
      addons: addons.filter((a) => a.disponible),
    };
  }

  async getBusinessInfo() {
    const [settings, schedules] = await Promise.all([
      this.businessRepo.getSettings(),
      this.businessRepo.getSchedules(),
    ]);

    return {
      settings,
      schedules,
      abiertoAhora: isBusinessOpenNow(schedules, new Date(), settings?.modoApertura),
    };
  }
}
