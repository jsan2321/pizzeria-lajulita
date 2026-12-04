import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { RolesGuard } from './auth/guards/roles.guard';
import { HealthController } from './health.controller';
import { AuthUsersProxyController } from './proxies/auth-users.proxy.controller';
import { CatalogProxyController } from './proxies/catalog.proxy.controller';
import { HttpProxyService } from './proxies/http-proxy.service';
import { NotificationsProxyController } from './proxies/notifications.proxy.controller';
import { OrdersProxyController } from './proxies/orders.proxy.controller';
import { PublicThrottlerGuard } from './rate-limit/public-throttler.guard';

@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 60,
      },
    ]),
    JwtModule.register({
      secret:
        process.env.JWT_SECRET ||
        'la_julita_chincha_alta_jwt_secret_key_2026_segura',
      signOptions: { expiresIn: process.env.JWT_EXPIRES_IN || '8h' },
    }),
  ],
  controllers: [
    HealthController,
    AuthUsersProxyController,
    CatalogProxyController,
    OrdersProxyController,
    NotificationsProxyController,
  ],
  providers: [
    HttpProxyService,
    {
      provide: APP_GUARD,
      useClass: PublicThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule {}
