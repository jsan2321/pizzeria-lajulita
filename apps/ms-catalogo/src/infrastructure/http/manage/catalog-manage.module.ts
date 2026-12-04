import { Module } from '@nestjs/common';
import { CatalogManageUseCases } from '../../../application/use-cases/catalog-manage.use-cases';
import {
  ADDON_REPOSITORY_PORT,
  AddonRepositoryPort,
} from '../../../domain/ports/addon.repository.port';
import {
  CATEGORY_REPOSITORY_PORT,
  CategoryRepositoryPort,
} from '../../../domain/ports/category.repository.port';
import {
  PRODUCT_REPOSITORY_PORT,
  ProductRepositoryPort,
} from '../../../domain/ports/product.repository.port';
import { CatalogManageController } from './catalog-manage.controller';

@Module({
  controllers: [CatalogManageController],
  providers: [
    {
      provide: CatalogManageUseCases,
      useFactory: (
        categoriesRepo: CategoryRepositoryPort,
        productsRepo: ProductRepositoryPort,
        addonsRepo: AddonRepositoryPort,
      ) => new CatalogManageUseCases(categoriesRepo, productsRepo, addonsRepo),
      inject: [
        CATEGORY_REPOSITORY_PORT,
        PRODUCT_REPOSITORY_PORT,
        ADDON_REPOSITORY_PORT,
      ],
    },
  ],
})
export class CatalogManageModule {}
