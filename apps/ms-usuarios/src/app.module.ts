import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { AuthModule } from './infrastructure/http/auth/auth.module';
import { DomainExceptionFilter } from './infrastructure/http/filters/domain-exception.filter';
import { HealthController } from './infrastructure/http/health/health.controller';
import { UsersModule } from './infrastructure/http/users/users.module';
import { PersistenceModule } from './infrastructure/persistence/persistence.module';
import { SecurityModule } from './infrastructure/security/security.module';

@Module({
  imports: [PersistenceModule, SecurityModule, AuthModule, UsersModule],
  controllers: [HealthController],
  providers: [
    {
      provide: APP_FILTER,
      useClass: DomainExceptionFilter,
    },
  ],
})
export class AppModule {}
