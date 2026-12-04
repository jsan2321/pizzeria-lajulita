import {
  EstadoPago,
  EstadoPedido,
  ModalidadAtencion,
  MomentoPago,
  RolUsuario,
} from '@lajulita/shared-contracts';
import { DomainException } from '../exceptions/domain.exception';
import {
  ContextoTransicion,
  EstadoPedidoBase,
  PedidoParaEstado,
} from './estado-pedido.interface';

export class EstadoListo extends EstadoPedidoBase {
  readonly nombre = EstadoPedido.LISTO;

  marcarEntregado(pedido: PedidoParaEstado, ctx: ContextoTransicion): void {
    this.exigirRol(
      ctx,
      [RolUsuario.CAJERO, RolUsuario.ADMIN],
      'Solo CAJERO o ADMIN pueden registrar la entrega o despacho del pedido.',
    );

    if (pedido.requiereAjustePago) {
      throw new DomainException(
        'CONFLICT',
        'El pedido fue editado tras el cobro; regularice el ajuste de pago en caja antes de entregar.',
        'PAYMENT_ADJUSTMENT_REQUIRED',
      );
    }

    const pago = pedido.obtenerPagoActivoResumen();
    if (!pago) {
      throw new DomainException(
        'CONFLICT',
        'El pedido no cuenta con un registro de pago activo.',
        'ACTIVE_PAYMENT_REQUIRED',
      );
    }

    // RN-24: Solo EN_LOCAL + AL_FINALIZAR_CONSUMO puede entregarse con pago PENDIENTE.
    const permiteDiferidoEnSalon =
      pedido.modalidad === ModalidadAtencion.EN_LOCAL &&
      pago.momento === MomentoPago.AL_FINALIZAR_CONSUMO;

    if (!permiteDiferidoEnSalon && pago.estado !== EstadoPago.CONFIRMADO) {
      throw new DomainException(
        'CONFLICT',
        'No se puede entregar el pedido: el pago debe estar CONFIRMADO antes de la entrega.',
        'PAYMENT_REQUIRED_BEFORE_DELIVERY',
      );
    }

    pedido.aplicarTransicion({
      nuevoEstado: EstadoPedido.ENTREGADO,
      accion: 'MARCAR_ENTREGADO',
      ctx,
      entregadoEn: ctx.ahora ?? new Date(),
      detalle: permiteDiferidoEnSalon && pago.estado === EstadoPago.PENDIENTE
        ? 'Pedido servido en mesa (pago pendiente al finalizar consumo)'
        : 'Pedido entregado/despachado con pago confirmado',
    });
  }

  cancelar(pedido: PedidoParaEstado, ctx: ContextoTransicion): void {
    // RN-11: Solo ADMIN puede cancelar pedidos en LISTO.
    this.exigirRol(
      ctx,
      [RolUsuario.ADMIN],
      'Solo ADMIN puede cancelar un pedido en estado LISTO.',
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
      detalle: `Cancelado en estado LISTO: ${motivo}`,
    });
  }

  revertirExcepcional(pedido: PedidoParaEstado, ctx: ContextoTransicion): void {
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
      nuevoEstado: EstadoPedido.EN_PREPARACION,
      accion: 'REVERTIR_ESTADO',
      ctx,
      listoEn: null,
      detalle: `Reversión excepcional LISTO -> EN_PREPARACION: ${motivo}`,
    });
  }
}
