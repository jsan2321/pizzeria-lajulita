import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { GenerarWhatsAppLinkUseCase } from './application/whatsapp-link.use-case';
import { ProcesarEventoUseCase } from './application/procesar-evento.use-case';
import {
  ALERT_STREAM_PORT,
  AlertStreamPort,
  ORDER_LOOKUP_PORT,
  OrderLookupPort,
  PROCESSED_EVENT_PORT,
  ProcessedEventPort,
} from './domain/ports/notificaciones.ports';
import { PedidosHttpAdapter } from './infrastructure/clients/pedidos-http.adapter';
import { DomainExceptionFilter } from './infrastructure/http/domain-exception.filter';
import { HealthController } from './infrastructure/http/health.controller';
import { NotificationsController } from './infrastructure/http/notifications.controller';
import { AlertStreamService } from './infrastructure/http/sse/alert-stream.service';
import { RabbitMQConsumerService } from './infrastructure/messaging/rabbitmq-consumer.service';
import { PrismaNotificacionesRepository } from './infrastructure/persistence/prisma-notificaciones.repository';
import { PrismaService } from './infrastructure/persistence/prisma.service';
import { JwtAuthGuard, RolesGuard } from './infrastructure/security/auth.guards';

@Module({
  imports: [
    JwtModule.register({
      secret:
        process.env.JWT_SECRET ||
        'la_julita_chincha_alta_jwt_secret_key_2026_segura',
      signOptions: { expiresIn: process.env.JWT_EXPIRES_IN || '8h' },
    }),
  ],
  controllers: [HealthController, NotificationsController],
  providers: [
    PrismaService,
    AlertStreamService,
    JwtAuthGuard,
    RolesGuard,
    {
      provide: APP_FILTER,
      useClass: DomainExceptionFilter,
    },
    {
      provide: PROCESSED_EVENT_PORT,
      useClass: PrismaNotificacionesRepository,
    },
    {
      provide: ALERT_STREAM_PORT,
      useExisting: AlertStreamService,
    },
    {
      provide: ORDER_LOOKUP_PORT,
      useClass: PedidosHttpAdapter,
    },
    {
      provide: ProcesarEventoUseCase,
      inject: [PROCESSED_EVENT_PORT, ALERT_STREAM_PORT],
      useFactory: (
        processedRepo: ProcessedEventPort,
        alertStream: AlertStreamPort,
      ) => new ProcesarEventoUseCase(processedRepo, alertStream),
    },
    {
      provide: GenerarWhatsAppLinkUseCase,
      inject: [ORDER_LOOKUP_PORT],
      useFactory: (orderLookup: OrderLookupPort) =>
        new GenerarWhatsAppLinkUseCase(orderLookup),
    },
    RabbitMQConsumerService,
  ],
})
export class AppModule {}
