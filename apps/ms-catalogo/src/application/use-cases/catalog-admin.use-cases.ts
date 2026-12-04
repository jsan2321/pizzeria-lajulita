import { BusinessScheduleEntity } from '../../domain/entities/catalog.entities';
import { DomainException } from '../../domain/exceptions/domain.exception';
import {
  AddonRepositoryPort,
  CreateAddonData,
  UpdateAddonData,
} from '../../domain/ports/addon.repository.port';
import {
  BusinessRepositoryPort,
  UpdateBusinessSettingsData,
} from '../../domain/ports/business.repository.port';
import {
  CategoryRepositoryPort,
  CreateCategoryData,
  UpdateCategoryData,
} from '../../domain/ports/category.repository.port';
import {
  CreateProductData,
  ProductRepositoryPort,
  UpdateProductData,
} from '../../domain/ports/product.repository.port';

export class CatalogAdminUseCases {
  constructor(
    private readonly categoriesRepo: CategoryRepositoryPort,
    private readonly productsRepo: ProductRepositoryPort,
    private readonly addonsRepo: AddonRepositoryPort,
    private readonly businessRepo: BusinessRepositoryPort,
  ) {}

  listCategories() {
    return this.categoriesRepo.findAll();
  }

  async createCategory(input: CreateCategoryData) {
    const existingSlug = await this.categoriesRepo.findBySlug(input.slug.trim());
    if (existingSlug) {
      throw new DomainException(
        'CONFLICT',
        `Ya existe una categoría con el slug "${input.slug}".`,
        'CATEGORY_SLUG_CONFLICT',
      );
    }
    return this.categoriesRepo.create({
      nombre: input.nombre.trim(),
      slug: input.slug.trim(),
      orden: input.orden,
    });
  }

  async updateCategory(id: string, data: UpdateCategoryData) {
    const existing = await this.categoriesRepo.findById(id);
    if (!existing) {
      throw new DomainException('NOT_FOUND', 'Categoría no encontrada.', 'CATEGORY_NOT_FOUND');
    }
    if (data.slug && data.slug !== existing.slug) {
      const slugOwner = await this.categoriesRepo.findBySlug(data.slug.trim());
      if (slugOwner) {
        throw new DomainException(
          'CONFLICT',
          `Ya existe otra categoría con el slug "${data.slug}".`,
          'CATEGORY_SLUG_CONFLICT',
        );
      }
    }
    if (data.activo === false) {
      const availableProducts = await this.categoriesRepo.countAvailableProducts(id);
      if (availableProducts > 0) {
        throw new DomainException(
          'CONFLICT',
          'No se puede desactivar una categoría con productos disponibles.',
          'CATEGORY_HAS_ACTIVE_PRODUCTS',
        );
      }
    }
    return this.categoriesRepo.update(id, data);
  }

  listProducts() {
    return this.productsRepo.findManageAll();
  }

  async createProduct(input: CreateProductData) {
    const category = await this.categoriesRepo.findById(input.categoryId);
    if (!category) {
      throw new DomainException('NOT_FOUND', 'Categoría destino no encontrada.', 'CATEGORY_NOT_FOUND');
    }
    const existingSlug = await this.productsRepo.findBySlug(input.slug.trim());
    if (existingSlug) {
      throw new DomainException(
        'CONFLICT',
        `Ya existe un producto con el slug "${input.slug}".`,
        'PRODUCT_SLUG_CONFLICT',
      );
    }
    if (!input.presentations.length) {
      throw new DomainException(
        'BAD_REQUEST',
        'El producto debe tener al menos una presentación.',
      );
    }
    for (const p of input.presentations) {
      if (p.precio <= 0) {
        throw new DomainException(
          'BAD_REQUEST',
          'El precio de cada presentación debe ser mayor a 0.',
        );
      }
    }
    return this.productsRepo.create(input);
  }

  async updateProduct(id: string, input: UpdateProductData) {
    const existing = await this.productsRepo.findById(id);
    if (!existing || existing.eliminado) {
      throw new DomainException('NOT_FOUND', 'Producto no encontrado.', 'PRODUCT_NOT_FOUND');
    }
    if (input.categoryId) {
      const category = await this.categoriesRepo.findById(input.categoryId);
      if (!category) {
        throw new DomainException('NOT_FOUND', 'Categoría destino no encontrada.', 'CATEGORY_NOT_FOUND');
      }
    }
    if (input.slug && input.slug !== existing.slug) {
      const slugOwner = await this.productsRepo.findBySlug(input.slug.trim());
      if (slugOwner) {
        throw new DomainException(
          'CONFLICT',
          `Ya existe otro producto con el slug "${input.slug}".`,
          'PRODUCT_SLUG_CONFLICT',
        );
      }
    }
    if (input.presentations) {
      if (input.presentations.length === 0) {
        throw new DomainException(
          'BAD_REQUEST',
          'El producto debe conservar al menos una presentación.',
        );
      }
      for (const p of input.presentations) {
        if (p.precio <= 0) {
          throw new DomainException(
            'BAD_REQUEST',
            'El precio de cada presentación debe ser mayor a 0.',
          );
        }
      }
    }
    return this.productsRepo.update(id, input);
  }

  async softDeleteProduct(id: string) {
    const existing = await this.productsRepo.findById(id);
    if (!existing || existing.eliminado) {
      throw new DomainException('NOT_FOUND', 'Producto no encontrado.', 'PRODUCT_NOT_FOUND');
    }
    await this.productsRepo.softDelete(id);
    return { deleted: true, id };
  }

  listAddons() {
    return this.addonsRepo.findAll();
  }

  createAddon(input: CreateAddonData) {
    if (input.precio < 0) {
      throw new DomainException(
        'BAD_REQUEST',
        'El precio del adicional no puede ser negativo.',
      );
    }
    return this.addonsRepo.create(input);
  }

  async updateAddon(id: string, data: UpdateAddonData) {
    const existing = await this.addonsRepo.findById(id);
    if (!existing) {
      throw new DomainException('NOT_FOUND', 'Adicional no encontrado.', 'ADDON_NOT_FOUND');
    }
    if (data.precio !== undefined && data.precio < 0) {
      throw new DomainException(
        'BAD_REQUEST',
        'El precio del adicional no puede ser negativo.',
      );
    }
    return this.addonsRepo.update(id, data);
  }

  async updateBusiness(input: {
    settings?: UpdateBusinessSettingsData;
    schedules?: BusinessScheduleEntity[];
  }) {
    if (input.settings?.deliveryFee !== undefined && input.settings.deliveryFee < 0) {
      throw new DomainException(
        'BAD_REQUEST',
        'La tarifa de delivery no puede ser negativa.',
      );
    }

    const updatedSettings = input.settings
      ? await this.businessRepo.updateSettings(input.settings)
      : await this.businessRepo.getSettings();

    const updatedSchedules = input.schedules?.length
      ? await this.businessRepo.upsertSchedules(input.schedules)
      : await this.businessRepo.getSchedules();

    return {
      settings: updatedSettings,
      schedules: updatedSchedules,
    };
  }
}
