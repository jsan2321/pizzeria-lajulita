import {
  EstadoPedidoActualizadoPayload,
  PedidoCanceladoPayload,
  PedidoConfirmadoPayload,
  PedidoCreadoPayload,
  PedidoModificadoPayload,
} from '@lajulita/shared-contracts';

export const PEDIDO_EVENT_PUBLISHER_PORT = Symbol('PEDIDO_EVENT_PUBLISHER_PORT');

export interface PedidoEventPublisherPort {
  publishOrderCreated(payload: PedidoCreadoPayload): Promise<void>;
  publishOrderConfirmed(payload: PedidoConfirmadoPayload): Promise<void>;
  publishOrderModified(payload: PedidoModificadoPayload): Promise<void>;
  publishOrderStateUpdated(payload: EstadoPedidoActualizadoPayload): Promise<void>;
  publishOrderCancelled(payload: PedidoCanceladoPayload): Promise<void>;
}
