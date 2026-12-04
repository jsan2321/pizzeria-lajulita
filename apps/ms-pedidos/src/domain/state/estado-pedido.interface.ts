import {
  EstadoPago,
  EstadoPedido,
  ModalidadAtencion,
  MomentoPago,
  RolUsuario,
} from '@lajulita/shared-contracts';
import { DomainException } from '../exceptions/domain.exception';

export interface ContextoTransicion {
  actorId: string;
  actorNombre: string;
  actorRol: RolUsuario;
  motivo?: string;
  ahora?: Date;
}

export interface PagoActivoResumen {
  momento: MomentoPago;
  estado: EstadoPago;
}

export interface PedidoParaEstado {
  readonly estado: EstadoPedido;
  readonly modalidad: ModalidadAtencion;
  readonly requiereAjustePago: boolean;
  obtenerPagoActivoResumen(): PagoActivoResumen | null;
  aplicarTransicion(params: {
    nuevoEstado: EstadoPedido;
    accion: string;
    ctx: ContextoTransicion;
    detalle?: string | null;
    confirmadoEn?: Date | null;
    enPreparacionEn?: Date | null;
    listoEn?: Date | null;
    entregadoEn?: Date | null;
    canceladoEn?: Date | null;
    motivoCancelacion?: string | null;
    canceladoPorId?: string | null;
    canceladoPorNombre?: string | null;
  }): void;
}

/**
 * Contrato del patrón State para la máquina de estados del Pedido (RN-05).
 */
export interface EstadoPedidoState {
  readonly nombre: EstadoPedido;
  confirmar(pedido: PedidoParaEstado, ctx: ContextoTransicion): void;
  iniciarPreparacion(pedido: PedidoParaEstado, ctx: ContextoTransicion): void;
  marcarListo(pedido: PedidoParaEstado, ctx: ContextoTransicion): void;
  marcarEntregado(pedido: PedidoParaEstado, ctx: ContextoTransicion): void;
  cancelar(pedido: PedidoParaEstado, ctx: ContextoTransicion): void;
  revertirExcepcional(pedido: PedidoParaEstado, ctx: ContextoTransicion): void;
}

/**
 * Clase base abstracta para evitar duplicación de rechazos por transición inválida.
 */
export abstract class EstadoPedidoBase implements EstadoPedidoState {
  abstract readonly nombre: EstadoPedido;

  confirmar(_pedido: PedidoParaEstado, _ctx: ContextoTransicion): void {
    this.lanzarTransicionInvalida('confirmar');
  }

  iniciarPreparacion(_pedido: PedidoParaEstado, _ctx: ContextoTransicion): void {
    this.lanzarTransicionInvalida('iniciar preparación');
  }

  marcarListo(_pedido: PedidoParaEstado, _ctx: ContextoTransicion): void {
    this.lanzarTransicionInvalida('marcar como listo');
  }

  marcarEntregado(_pedido: PedidoParaEstado, _ctx: ContextoTransicion): void {
    this.lanzarTransicionInvalida('marcar como entregado');
  }

  cancelar(_pedido: PedidoParaEstado, _ctx: ContextoTransicion): void {
    this.lanzarTransicionInvalida('cancelar');
  }

  revertirExcepcional(_pedido: PedidoParaEstado, _ctx: ContextoTransicion): void {
    this.lanzarTransicionInvalida('revertir excepcionalmente');
  }

  protected exigirRol(
    ctx: ContextoTransicion,
    rolesPermitidos: RolUsuario[],
    mensaje: string,
  ): void {
    if (!rolesPermitidos.includes(ctx.actorRol)) {
      throw new DomainException('FORBIDDEN', mensaje, 'INSUFFICIENT_ROLE_FOR_STATE');
    }
  }

  protected exigirMotivo(ctx: ContextoTransicion, mensaje: string): string {
    const motivo = ctx.motivo?.trim();
    if (!motivo) {
      throw new DomainException('BAD_REQUEST', mensaje, 'REASON_REQUIRED');
    }
    return motivo;
  }

  protected lanzarTransicionInvalida(accion: string): never {
    throw new DomainException(
      'CONFLICT',
      `No se puede ${accion} un pedido en estado ${this.nombre}.`,
      'INVALID_STATE_TRANSITION',
    );
  }
}
