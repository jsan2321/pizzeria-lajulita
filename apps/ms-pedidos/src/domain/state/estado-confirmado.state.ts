import { EstadoPedido, RolUsuario } from '@lajulita/shared-contracts';
import {
  ContextoTransicion,
  EstadoPedidoBase,
  PedidoParaEstado,
} from './estado-pedido.interface';

export class EstadoConfirmado extends EstadoPedidoBase {
  readonly nombre = EstadoPedido.CONFIRMADO;

  iniciarPreparacion(pedido: PedidoParaEstado, ctx: ContextoTransicion): void {
    this.exigirRol(
      ctx,
      [RolUsuario.COCINA, RolUsuario.ADMIN],
      'Solo COCINA o ADMIN pueden iniciar la preparación del pedido.',
    );

    pedido.aplicarTransicion({
      nuevoEstado: EstadoPedido.EN_PREPARACION,
      accion: 'INICIAR_PREPARACION',
      ctx,
      enPreparacionEn: ctx.ahora ?? new Date(),
      detalle: 'Cocina inició la preparación del pedido',
    });
  }

  cancelar(pedido: PedidoParaEstado, ctx: ContextoTransicion): void {
    this.exigirRol(
      ctx,
      [RolUsuario.CAJERO, RolUsuario.ADMIN],
      'Solo CAJERO o ADMIN pueden cancelar un pedido confirmado antes de iniciar preparación.',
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
      detalle: `Cancelado en estado CONFIRMADO: ${motivo}`,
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
      nuevoEstado: EstadoPedido.PENDIENTE,
      accion: 'REVERTIR_ESTADO',
      ctx,
      confirmadoEn: null,
      detalle: `Reversión excepcional CONFIRMADO -> PENDIENTE: ${motivo}`,
    });
  }
}
