import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { CatalogAdminModule } from './infrastructure/http/admin/catalog-admin.module';
import { DomainExceptionFilter } from './infrastructure/http/filters/domain-exception.filter';
import { HealthController } from './infrastructure/http/health/health.controller';
import { CatalogInternalModule } from './infrastructure/http/internal/catalog-internal.module';
import { CatalogManageModule } from './infrastructure/http/manage/catalog-manage.module';
import { CatalogPublicModule } from './infrastructure/http/public/catalog-public.module';
import { PersistenceModule } from './infrastructure/persistence/persistence.module';

@Module({
  imports: [
    PersistenceModule,
    CatalogPublicModule,
    CatalogManageModule,
    CatalogAdminModule,
    CatalogInternalModule,
  ],
  controllers: [HealthController],
  providers: [
    {
      provide: APP_FILTER,
      useClass: DomainExceptionFilter,
    },
  ],
})
export class AppModule {}
