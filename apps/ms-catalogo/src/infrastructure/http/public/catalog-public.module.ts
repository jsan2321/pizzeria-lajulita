import { Module } from '@nestjs/common';
import { CatalogPublicUseCases } from '../../../application/use-cases/catalog-public.use-cases';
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
import { CatalogPublicController } from './catalog-public.controller';

@Module({
  controllers: [CatalogPublicController],
  providers: [
    {
      provide: CatalogPublicUseCases,
      useFactory: (
        categoriesRepo: CategoryRepositoryPort,
        productsRepo: ProductRepositoryPort,
        addonsRepo: AddonRepositoryPort,
        businessRepo: BusinessRepositoryPort,
      ) =>
        new CatalogPublicUseCases(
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
export class CatalogPublicModule {}
