import { Global, Module } from '@nestjs/common';
import { PEDIDO_REPOSITORY_PORT } from '../../domain/ports/pedido-repository.port';
import { PrismaPedidoRepository } from './prisma-pedido.repository';
import { PrismaService } from './prisma.service';

@Global()
@Module({
  providers: [
    PrismaService,
    {
      provide: PEDIDO_REPOSITORY_PORT,
      useClass: PrismaPedidoRepository,
    },
  ],
  exports: [PrismaService, PEDIDO_REPOSITORY_PORT],
})
export class PersistenceModule {}
