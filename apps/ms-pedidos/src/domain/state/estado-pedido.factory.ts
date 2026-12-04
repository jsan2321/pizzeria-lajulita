import { EstadoPedido } from '@lajulita/shared-contracts';
import { EstadoCancelado } from './estado-cancelado.state';
import { EstadoConfirmado } from './estado-confirmado.state';
import { EstadoEnPreparacion } from './estado-en-preparacion.state';
import { EstadoEntregado } from './estado-entregado.state';
import { EstadoPedidoState } from './estado-pedido.interface';
import { EstadoPendiente } from './estado-pendiente.state';
import { EstadoListo } from './estado-listo.state';

const STATES: Record<EstadoPedido, EstadoPedidoState> = {
  [EstadoPedido.PENDIENTE]: new EstadoPendiente(),
  [EstadoPedido.CONFIRMADO]: new EstadoConfirmado(),
  [EstadoPedido.EN_PREPARACION]: new EstadoEnPreparacion(),
  [EstadoPedido.LISTO]: new EstadoListo(),
  [EstadoPedido.ENTREGADO]: new EstadoEntregado(),
  [EstadoPedido.CANCELADO]: new EstadoCancelado(),
};

export function resolverEstadoPedido(estado: EstadoPedido): EstadoPedidoState {
  return STATES[estado];
}
