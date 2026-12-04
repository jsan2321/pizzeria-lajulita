import {
  EstadoPago,
  EstadoPedido,
  MomentoPago,
  RolUsuario,
} from '@lajulita/shared-contracts';
import { DomainException } from '../exceptions/domain.exception';
import {
  ContextoTransicion,
  EstadoPedidoBase,
  PedidoParaEstado,
} from './estado-pedido.interface';

export class EstadoPendiente extends EstadoPedidoBase {
  readonly nombre = EstadoPedido.PENDIENTE;

  confirmar(pedido: PedidoParaEstado, ctx: ContextoTransicion): void {
    this.exigirRol(
      ctx,
      [RolUsuario.CAJERO, RolUsuario.ADMIN],
      'Solo CAJERO o ADMIN pueden confirmar un pedido para cocina.',
    );

    const pago = pedido.obtenerPagoActivoResumen();
    if (!pago) {
      throw new DomainException(
        'CONFLICT',
        'El pedido no cuenta con un registro de pago activo.',
        'ACTIVE_PAYMENT_REQUIRED',
      );
    }

    // RN-23: Si el momento es ANTICIPADO, exige pago CONFIRMADO antes de pasar a cocina.
    if (
      pago.momento === MomentoPago.ANTICIPADO &&
      pago.estado !== EstadoPago.CONFIRMADO
    ) {
      throw new DomainException(
        'CONFLICT',
        'No se puede pasar a cocina: el pago anticipado aún está pendiente de confirmación.',
        'PAYMENT_REQUIRED_BEFORE_KITCHEN',
      );
    }

    pedido.aplicarTransicion({
      nuevoEstado: EstadoPedido.CONFIRMADO,
      accion: 'CONFIRMAR_PEDIDO',
      ctx,
      confirmadoEn: ctx.ahora ?? new Date(),
      detalle: 'Pedido confirmado y enviado a cola FIFO de cocina',
    });
  }

  cancelar(pedido: PedidoParaEstado, ctx: ContextoTransicion): void {
    this.exigirRol(
      ctx,
      [RolUsuario.CAJERO, RolUsuario.ADMIN],
      'Solo CAJERO o ADMIN pueden cancelar un pedido pendiente.',
    );
    const motivo = this.exigirMotivo(
      ctx,
      'El motivo de cancelación es obligatorio.',
    );

    pedido.aplicarTransicion({
      nuevoEstado: EstadoPedido.CANCELADO,
      accion: 'CANCELAR_PEDIDO',
      ctx,
      canceladoEn: ctx.ahora ?? new Date(),
      motivoCancelacion: motivo,
      canceladoPorId: ctx.actorId,
      canceladoPorNombre: ctx.actorNombre,
      detalle: `Cancelado en estado PENDIENTE: ${motivo}`,
    });
  }
}
