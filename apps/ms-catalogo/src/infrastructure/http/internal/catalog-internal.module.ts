import { Module } from '@nestjs/common';
import { CatalogInternalUseCases } from '../../../application/use-cases/catalog-internal.use-cases';
import {
  ADDON_REPOSITORY_PORT,
  AddonRepositoryPort,
} from '../../../domain/ports/addon.repository.port';
import {
  BUSINESS_REPOSITORY_PORT,
  BusinessRepositoryPort,
} from '../../../domain/ports/business.repository.port';
import {
  PRODUCT_REPOSITORY_PORT,
  ProductRepositoryPort,
} from '../../../domain/ports/product.repository.port';
import { CatalogInternalController } from './catalog-internal.controller';

@Module({
  controllers: [CatalogInternalController],
  providers: [
    {
      provide: CatalogInternalUseCases,
      useFactory: (
        productsRepo: ProductRepositoryPort,
        addonsRepo: AddonRepositoryPort,
        businessRepo: BusinessRepositoryPort,
      ) => new CatalogInternalUseCases(productsRepo, addonsRepo, businessRepo),
      inject: [
        PRODUCT_REPOSITORY_PORT,
        ADDON_REPOSITORY_PORT,
        BUSINESS_REPOSITORY_PORT,
      ],
    },
  ],
})
export class CatalogInternalModule {}
