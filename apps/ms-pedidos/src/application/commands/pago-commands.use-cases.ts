import { MetodoPago, MomentoPago } from '@lajulita/shared-contracts';
import { DomainException } from '../../domain/exceptions/domain.exception';
import { PedidoRepositoryPort } from '../../domain/ports/pedido-repository.port';
import {
  ActorUsuario,
  mapPedidoOperativoView,
  PedidoOperativoView,
} from '../dto/pedido-app.dto';

export class PagoCommandsUseCases {
  constructor(private readonly pedidoRepo: PedidoRepositoryPort) {}

  async confirmarPago(
    orderId: string,
    referenciaYape: string | undefined,
    actor: ActorUsuario,
  ): Promise<PedidoOperativoView> {
    const pedido = await this.obtenerPedidoOError(orderId);
    pedido.confirmarPago({ id: actor.id, nombre: actor.nombre }, referenciaYape);

    const actualizado = await this.pedidoRepo.saveOrderUpdate(pedido, false);
    return mapPedidoOperativoView(actualizado);
  }

  async anularPagoPendiente(
    orderId: string,
    params: {
      motivo: string;
      nuevoMetodo?: MetodoPago;
      nuevoMomento?: MomentoPago;
    },
    actor: ActorUsuario,
  ): Promise<PedidoOperativoView> {
    const pedido = await this.obtenerPedidoOError(orderId);
    pedido.anularPagoPendiente(params, { id: actor.id, nombre: actor.nombre });

    const actualizado = await this.pedidoRepo.saveOrderUpdate(pedido, false);
    return mapPedidoOperativoView(actualizado);
  }

  async registrarDevolucion(
    orderId: string,
    motivo: string,
    actor: ActorUsuario,
  ): Promise<PedidoOperativoView> {
    const pedido = await this.obtenerPedidoOError(orderId);
    pedido.registrarDevolucion(motivo, { id: actor.id, nombre: actor.nombre });

    const actualizado = await this.pedidoRepo.saveOrderUpdate(pedido, false);
    return mapPedidoOperativoView(actualizado);
  }

  private async obtenerPedidoOError(orderId: string) {
    const pedido = await this.pedidoRepo.findById(orderId);
    if (!pedido) {
      throw new DomainException(
        'NOT_FOUND',
        `Pedido no encontrado: ${orderId}`,
        'ORDER_NOT_FOUND',
      );
    }
    return pedido;
  }
}
