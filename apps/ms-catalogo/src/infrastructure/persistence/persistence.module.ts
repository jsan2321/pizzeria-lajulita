import { Global, Module } from '@nestjs/common';
import { ADDON_REPOSITORY_PORT } from '../../domain/ports/addon.repository.port';
import { BUSINESS_REPOSITORY_PORT } from '../../domain/ports/business.repository.port';
import { CATEGORY_REPOSITORY_PORT } from '../../domain/ports/category.repository.port';
import { PRODUCT_REPOSITORY_PORT } from '../../domain/ports/product.repository.port';
import { PrismaAddonRepository } from './prisma-addon.repository';
import { PrismaBusinessRepository } from './prisma-business.repository';
import { PrismaCategoryRepository } from './prisma-category.repository';
import { PrismaProductRepository } from './prisma-product.repository';
import { PrismaService } from './prisma.service';

@Global()
@Module({
  providers: [
    PrismaService,
    { provide: CATEGORY_REPOSITORY_PORT, useClass: PrismaCategoryRepository },
    { provide: PRODUCT_REPOSITORY_PORT, useClass: PrismaProductRepository },
    { provide: ADDON_REPOSITORY_PORT, useClass: PrismaAddonRepository },
    { provide: BUSINESS_REPOSITORY_PORT, useClass: PrismaBusinessRepository },
  ],
  exports: [
    PrismaService,
    CATEGORY_REPOSITORY_PORT,
    PRODUCT_REPOSITORY_PORT,
    ADDON_REPOSITORY_PORT,
    BUSINESS_REPOSITORY_PORT,
  ],
})
export class PersistenceModule {}
