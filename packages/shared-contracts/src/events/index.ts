import { EstadoPedido, ModalidadAtencion, OrigenPedido } from '../enums';

export const ORDER_EVENTS_EXCHANGE = 'julita.orders.events';

export const OrderRoutingKeys = {
  PEDIDO_CREADO: 'order.created',
  PEDIDO_CONFIRMADO: 'order.confirmed',
  PEDIDO_MODIFICADO: 'order.modified',
  ESTADO_ACTUALIZADO: 'order.state_updated',
  PEDIDO_CANCELADO: 'order.cancelled',
} as const;

export type OrderRoutingKey = (typeof OrderRoutingKeys)[keyof typeof OrderRoutingKeys];

/**
 * Sobre estándar de eventos de dominio para consumo idempotente en RabbitMQ.
 */
export interface DomainEventEnvelope<TPayload> {
  eventId: string;
  eventType: OrderRoutingKey;
  occurredAt: string;
  version: 1;
  payload: TPayload;
}

export interface PedidoCreadoPayload {
  pedidoId: string;
  codigo: string;
  origen: OrigenPedido;
  modalidad: ModalidadAtencion;
  clienteNombre: string;
  celular: string | null;
  total: number;
  creadoEn: string;
}

export interface ResumenItemEvento {
  nombre: string;
  presentacion: string;
  cantidad: number;
}

export interface PedidoConfirmadoPayload {
  pedidoId: string;
  codigo: string;
  modalidad: ModalidadAtencion;
  confirmadoEn: string;
  resumenItems: ResumenItemEvento[];
}

export interface PedidoModificadoPayload {
  pedidoId: string;
  codigo: string;
  modificadoEn: string;
  resumenCambios: string;
}

export interface EstadoPedidoActualizadoPayload {
  pedidoId: string;
  codigo: string;
  estadoAnterior: EstadoPedido;
  nuevoEstado: EstadoPedido;
  clienteNombre: string;
  celular: string | null;
  actualizadoEn: string;
}

export interface PedidoCanceladoPayload {
  pedidoId: string;
  codigo: string;
  estadoPrevio: EstadoPedido;
  motivo: string;
  clienteNombre: string;
  celular: string | null;
  canceladoEn: string;
}
