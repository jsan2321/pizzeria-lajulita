import { Module } from '@nestjs/common';
import { CatalogAdminUseCases } from '../../../application/use-cases/catalog-admin.use-cases';
import {
  ADDON_REPOSITORY_PORT,
  AddonRepositoryPort,
} from '../../../domain/ports/addon.repository.port';
import {
  BUSINESS_REPOSITORY_PORT,
  BusinessRepositoryPort,
} from '../../../domain/ports/business.repository.port';
import {
  CATEGORY_REPOSITORY_PORT,
  CategoryRepositoryPort,
} from '../../../domain/ports/category.repository.port';
import {
  PRODUCT_REPOSITORY_PORT,
  ProductRepositoryPort,
} from '../../../domain/ports/product.repository.port';
import { CatalogAddonsController } from './catalog-addons.controller';
import { CatalogBusinessController } from './catalog-business.controller';
import { CatalogCategoriesController } from './catalog-categories.controller';
import { CatalogProductsController } from './catalog-products.controller';

@Module({
  controllers: [
    CatalogCategoriesController,
    CatalogProductsController,
    CatalogAddonsController,
    CatalogBusinessController,
  ],
  providers: [
    {
      provide: CatalogAdminUseCases,
      useFactory: (
        categoriesRepo: CategoryRepositoryPort,
        productsRepo: ProductRepositoryPort,
        addonsRepo: AddonRepositoryPort,
        businessRepo: BusinessRepositoryPort,
      ) =>
        new CatalogAdminUseCases(
          categoriesRepo,
          productsRepo,
          addonsRepo,
          businessRepo,
        ),
      inject: [
        CATEGORY_REPOSITORY_PORT,
        PRODUCT_REPOSITORY_PORT,
        ADDON_REPOSITORY_PORT,
        BUSINESS_REPOSITORY_PORT,
      ],
    },
  ],
})
export class CatalogAdminModule {}
