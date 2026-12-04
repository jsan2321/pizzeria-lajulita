import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { DomainExceptionFilter } from './infrastructure/http/filters/domain-exception.filter';
import { HealthController } from './infrastructure/http/health/health.controller';
import { PedidosHttpModule } from './infrastructure/http/pedidos-http.module';
import { PersistenceModule } from './infrastructure/persistence/persistence.module';
import { SecurityModule } from './infrastructure/security/security.module';

@Module({
  imports: [PersistenceModule, SecurityModule, PedidosHttpModule],
  controllers: [HealthController],
  providers: [
    {
      provide: APP_FILTER,
      useClass: DomainExceptionFilter,
    },
  ],
})
export class AppModule {}
