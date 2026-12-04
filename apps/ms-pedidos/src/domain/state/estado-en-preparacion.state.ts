import { EstadoPedido, RolUsuario } from '@lajulita/shared-contracts';
import {
  ContextoTransicion,
  EstadoPedidoBase,
  PedidoParaEstado,
} from './estado-pedido.interface';

export class EstadoEnPreparacion extends EstadoPedidoBase {
  readonly nombre = EstadoPedido.EN_PREPARACION;

  marcarListo(pedido: PedidoParaEstado, ctx: ContextoTransicion): void {
    this.exigirRol(
      ctx,
      [RolUsuario.COCINA, RolUsuario.ADMIN],
      'Solo COCINA o ADMIN pueden marcar el pedido como LISTO.',
    );

    pedido.aplicarTransicion({
      nuevoEstado: EstadoPedido.LISTO,
      accion: 'MARCAR_LISTO',
      ctx,
      listoEn: ctx.ahora ?? new Date(),
      detalle: 'Cocina culminó la preparación del pedido completo',
    });
  }

  cancelar(pedido: PedidoParaEstado, ctx: ContextoTransicion): void {
    // RN-11: Solo ADMIN puede cancelar pedidos en EN_PREPARACION.
    this.exigirRol(
      ctx,
      [RolUsuario.ADMIN],
      'Solo ADMIN puede cancelar un pedido que ya está EN_PREPARACION.',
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
      detalle: `Cancelado en estado EN_PREPARACION: ${motivo}`,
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
      nuevoEstado: EstadoPedido.CONFIRMADO,
      accion: 'REVERTIR_ESTADO',
      ctx,
      enPreparacionEn: null,
      detalle: `Reversión excepcional EN_PREPARACION -> CONFIRMADO: ${motivo}`,
    });
  }
}
