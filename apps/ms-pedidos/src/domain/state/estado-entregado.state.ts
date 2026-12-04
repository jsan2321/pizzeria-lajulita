import { EstadoPedido, RolUsuario } from '@lajulita/shared-contracts';
import { DomainException } from '../exceptions/domain.exception';
import {
  ContextoTransicion,
  EstadoPedidoBase,
  PedidoParaEstado,
} from './estado-pedido.interface';

export class EstadoEntregado extends EstadoPedidoBase {
  readonly nombre = EstadoPedido.ENTREGADO;

  cancelar(_pedido: PedidoParaEstado, _ctx: ContextoTransicion): void {
    // RN-11: Ningún pedido ENTREGADO puede cancelarse.
    throw new DomainException(
      'CONFLICT',
      'Un pedido ENTREGADO no puede ser cancelado.',
      'DELIVERED_ORDER_CANNOT_BE_CANCELLED',
    );
  }

  revertirExcepcional(pedido: PedidoParaEstado, ctx: ContextoTransicion): void {
    // RF-34: Corrección excepcional 1 paso atrás por ADMIN ante toque accidental.
    this.exigirRol(
      ctx,
      [RolUsuario.ADMIN],
      'Solo ADMIN puede realizar una reversión excepcional de estado.',
    );
    const motivo = this.exigirMotivo(
      ctx,
      'El motivo para revertir el estado es obligatorio.',
    );

    pedido.aplicarTransicion({
      nuevoEstado: EstadoPedido.LISTO,
      accion: 'REVERTIR_ESTADO',
      ctx,
      entregadoEn: null,
      detalle: `Reversión excepcional ENTREGADO -> LISTO: ${motivo}`,
    });
  }
}
