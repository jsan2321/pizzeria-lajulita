import { Module } from '@nestjs/common';
import { PagoCommandsUseCases } from '../../application/commands/pago-commands.use-cases';
import { PedidoCommandsUseCases } from '../../application/commands/pedido-commands.use-cases';
import { PedidoQueriesUseCases } from '../../application/queries/pedido-queries.use-cases';
import {
  CATALOGO_QUERY_PORT,
  CatalogoQueryPort,
} from '../../domain/ports/catalogo-query.port';
import {
  PEDIDO_EVENT_PUBLISHER_PORT,
  PedidoEventPublisherPort,
} from '../../domain/ports/pedido-event-publisher.port';
import {
  PEDIDO_REPOSITORY_PORT,
  PedidoRepositoryPort,
} from '../../domain/ports/pedido-repository.port';
import { CatalogoHttpAdapter } from '../clients/catalogo-http.adapter';
import { RabbitMQPublisherAdapter } from '../messaging/rabbitmq-publisher.adapter';
import { CustomersController } from './controllers/customers.controller';
import { OrdersCashierController } from './controllers/orders-cashier.controller';
import { OrdersKitchenController } from './controllers/orders-kitchen.controller';
import { OrdersPublicController } from './controllers/orders-public.controller';
import { PaymentsController } from './controllers/payments.controller';
import { ReportsController } from './controllers/reports.controller';

@Module({
  controllers: [
    OrdersPublicController,
    OrdersKitchenController,
    OrdersCashierController,
    PaymentsController,
    CustomersController,
    ReportsController,
  ],
  providers: [
    {
      provide: CATALOGO_QUERY_PORT,
      useClass: CatalogoHttpAdapter,
    },
    {
      provide: PEDIDO_EVENT_PUBLISHER_PORT,
      useClass: RabbitMQPublisherAdapter,
    },
    {
      provide: PedidoCommandsUseCases,
      inject: [
        PEDIDO_REPOSITORY_PORT,
        CATALOGO_QUERY_PORT,
        PEDIDO_EVENT_PUBLISHER_PORT,
      ],
      useFactory: (
        pedidoRepo: PedidoRepositoryPort,
        catalogoPort: CatalogoQueryPort,
        eventPublisher: PedidoEventPublisherPort,
      ) => new PedidoCommandsUseCases(pedidoRepo, catalogoPort, eventPublisher),
    },
    {
      provide: PagoCommandsUseCases,
      inject: [PEDIDO_REPOSITORY_PORT],
      useFactory: (pedidoRepo: PedidoRepositoryPort) =>
        new PagoCommandsUseCases(pedidoRepo),
    },
    {
      provide: PedidoQueriesUseCases,
      inject: [PEDIDO_REPOSITORY_PORT],
      useFactory: (pedidoRepo: PedidoRepositoryPort) =>
        new PedidoQueriesUseCases(pedidoRepo),
    },
  ],
})
export class PedidosHttpModule {}
