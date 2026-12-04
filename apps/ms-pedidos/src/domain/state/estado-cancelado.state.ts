import { EstadoPedido } from '@lajulita/shared-contracts';
import { DomainException } from '../exceptions/domain.exception';
import {
  ContextoTransicion,
  EstadoPedidoBase,
  PedidoParaEstado,
} from './estado-pedido.interface';

/**
 * RN-05: CANCELADO es un estado terminal irreversible.
 */
export class EstadoCancelado extends EstadoPedidoBase {
  readonly nombre = EstadoPedido.CANCELADO;

  protected lanzarTransicionInvalida(accion: string): never {
    throw new DomainException(
      'CONFLICT',
      `No se puede ${accion}: el pedido está CANCELADO y es irreversible.`,
      'ORDER_CANCELLED_IRREVERSIBLE',
    );
  }

  cancelar(_pedido: PedidoParaEstado, _ctx: ContextoTransicion): void {
    this.lanzarTransicionInvalida('cancelar');
  }

  revertirExcepcional(_pedido: PedidoParaEstado, _ctx: ContextoTransicion): void {
    this.lanzarTransicionInvalida('revertir');
  }
}
