import {
  EstadoPago,
  EstadoPedido,
  ModalidadAtencion,
  OrigenPedido,
} from '@lajulita/shared-contracts';
import { ClienteOperativo } from '../entities/cliente-operativo.entity';
import { Pedido } from '../entities/pedido.entity';

export const PEDIDO_REPOSITORY_PORT = Symbol('PEDIDO_REPOSITORY_PORT');

export interface HistorialPedidosFilter {
  codigo?: string;
  estado?: EstadoPedido;
  estadoPago?: EstadoPago;
  modalidad?: ModalidadAtencion;
  origen?: OrigenPedido;
  celular?: string;
  desde?: string;
  hasta?: string;
  page: number;
  limit: number;
}

export interface DashboardMetricsResult {
  rango: { desde: string; hasta: string; zonaHoraria: string };
  ventasNetas: number;
  totalPedidos: number;
  ticketPromedio: number;
  devolucionesTotal: number;
  totalCancelados: number;
  ventasPorDia: Array<{ fecha: string; pedidos: number; total: number }>;
  top5Productos: Array<{
    productId: string;
    nombre: string;
    cantidadTotal: number;
    ingresosTotal: number;
  }>;
  porEstado: Array<{ estado: EstadoPedido; cantidad: number }>;
  porModalidad: Array<{
    modalidad: ModalidadAtencion;
    pedidos: number;
    total: number;
  }>;
  porMetodoPago: Array<{
    metodo: string;
    pagos: number;
    total: number;
  }>;
  cancelaciones: Array<{
    id: string;
    codigo: string;
    modalidad: ModalidadAtencion;
    total: number;
    motivoCancelacion: string | null;
    canceladoPorNombre: string | null;
    canceladoEn: Date | null;
    estadoPago: EstadoPago | null;
  }>;
}

export interface UpsertClienteData {
  celular: string;
  nombre: string;
  ultimaDireccion?: string | null;
  ultimaReferencia?: string | null;
}

export interface PedidoRepositoryPort {
  nextOrderCode(): Promise<string>;
  upsertCustomerProfile(data: UpsertClienteData): Promise<ClienteOperativo>;
  findCustomerHistory(
    celular: string,
  ): Promise<{ profile: ClienteOperativo | null; orders: Pedido[] }>;
  anonymizeCustomer(celular: string): Promise<ClienteOperativo | null>;

  saveNewOrder(pedido: Pedido): Promise<Pedido>;
  saveOrderUpdate(pedido: Pedido, replaceItems: boolean): Promise<Pedido>;
  findById(id: string): Promise<Pedido | null>;
  findByCodeAndPhone(codigo: string, celular: string): Promise<Pedido | null>;

  findCashierInbox(): Promise<Pedido[]>;
  findKitchenQueue(): Promise<Pedido[]>;
  findHistory(
    filter: HistorialPedidosFilter,
  ): Promise<{ items: Pedido[]; total: number }>;
  getDashboardMetrics(desde: string, hasta: string): Promise<DashboardMetricsResult>;
}
