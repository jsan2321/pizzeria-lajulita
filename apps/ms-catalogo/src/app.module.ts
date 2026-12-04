import { Module } from '@nestjs/common';
import { CatalogAdminUseCases } from './application/use-cases/catalog-admin.use-cases';
import { CatalogInternalUseCases } from './application/use-cases/catalog-internal.use-cases';
import { CatalogPublicUseCases } from './application/use-cases/catalog-public.use-cases';
import {
  CATALOG_REPOSITORY_PORT,
  CatalogRepositoryPort,
} from './domain/ports/catalog.ports';
import { CatalogAdminController } from './infrastructure/http/catalog-admin.controller';
import { CatalogInternalController } from './infrastructure/http/catalog-internal.controller';
import { CatalogPublicController } from './infrastructure/http/catalog-public.controller';
import { PrismaCatalogRepository } from './infrastructure/persistence/prisma-catalog.repository';
import { PrismaService } from './infrastructure/persistence/prisma.service';

@Module({
  controllers: [
    CatalogPublicController,
    CatalogAdminController,
    CatalogInternalController,
  ],
  providers: [
    PrismaService,
    {
      provide: CATALOG_REPOSITORY_PORT,
      useClass: PrismaCatalogRepository,
    },
    {
      provide: CatalogPublicUseCases,
      useFactory: (repo: CatalogRepositoryPort) => new CatalogPublicUseCases(repo),
      inject: [CATALOG_REPOSITORY_PORT],
    },
    {
      provide: CatalogAdminUseCases,
      useFactory: (repo: CatalogRepositoryPort) => new CatalogAdminUseCases(repo),
      inject: [CATALOG_REPOSITORY_PORT],
    },
    {
      provide: CatalogInternalUseCases,
      useFactory: (repo: CatalogRepositoryPort) => new CatalogInternalUseCases(repo),
      inject: [CATALOG_REPOSITORY_PORT],
    },
  ],
})
export class AppModule {}
