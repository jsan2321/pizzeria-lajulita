import {
  EstadoPago,
  EstadoPedido,
  MetodoPago,
  ModalidadAtencion,
  MomentoPago,
  OrigenPedido,
  RolUsuario,
} from '@lajulita/shared-contracts';
import { Pedido } from '../../domain/entities/pedido.entity';
import { ItemSolicitudInput } from '../../domain/factory/pedido.factory';

export interface ActorUsuario {
  id: string;
  nombre: string;
  rol: RolUsuario;
}

export interface CrearPedidoWebCommand {
  modalidad: ModalidadAtencion;
  clienteNombre: string;
  clienteCelular: string;
  direccion?: string;
  referencia?: string;
  metodoPago: MetodoPago;
  momentoPago: MomentoPago;
  items: ItemSolicitudInput[];
}

export interface CrearPedidoCajaCommand {
  origen: OrigenPedido;
  modalidad: ModalidadAtencion;
  clienteNombre?: string;
  clienteCelular?: string;
  direccion?: string;
  referencia?: string;
  mesa?: string;
  metodoPago: MetodoPago;
  momentoPago: MomentoPago;
  pagoConfirmadoInmediato?: boolean;
  referenciaYape?: string;
  confirmarInmediato?: boolean;
  items: ItemSolicitudInput[];
}

export interface EditarPedidoCommand {
  items: ItemSolicitudInput[];
  clienteNombre?: string;
  clienteCelular?: string | null;
  direccion?: string | null;
  referencia?: string | null;
  mesa?: string | null;
  notaModificacion?: string;
}

export interface PedidoItemView {
  id?: string;
  productId: string;
  presentationId: string;
  categoryId: string | null;
  nombreSnapshot: string;
  presentacionSnapshot: string;
  precioBaseSnapshot: number;
  ingredientesRemovidos: string[];
  adicionalesSnapshot: Array<{ id: string; nombre: string; precio: number }>;
  observaciones: string | null;
  cantidad: number;
  precioUnitarioSnapshot: number;
  subtotal: number;
}

export interface PagoView {
  id?: string;
  metodo: MetodoPago;
  momento: MomentoPago;
  estado: EstadoPago;
  monto: number;
  referenciaYape: string | null;
  motivoAnulacion: string | null;
  motivoDevolucion: string | null;
  confirmadoPorNombre: string | null;
  confirmadoEn: Date | null;
  devueltoEn: Date | null;
  creadoEn: Date;
}

export interface PedidoOperativoView {
  id: string;
  codigo: string;
  origen: OrigenPedido;
  modalidad: ModalidadAtencion;
  estado: EstadoPedido;
  clienteNombre: string;
  clienteCelular: string | null;
  direccion: string | null;
  referencia: string | null;
  mesa: string | null;
  total: number;
  modificadoParaCocina: boolean;
  notaModificacion: string | null;
  requiereAjustePago: boolean;
  motivoCancelacion: string | null;
  canceladoPorNombre: string | null;
  creadoEn: Date;
  confirmadoEn: Date | null;
  enPreparacionEn: Date | null;
  listoEn: Date | null;
  entregadoEn: Date | null;
  canceladoEn: Date | null;
  pagoActivo: PagoView | null;
  items: PedidoItemView[];
}

export interface PedidoSeguimientoPublicoView {
  codigo: string;
  estado: EstadoPedido;
  modalidad: ModalidadAtencion;
  origen: OrigenPedido;
  clienteNombre: string;
  total: number;
  creadoEn: Date;
  confirmadoEn: Date | null;
  enPreparacionEn: Date | null;
  listoEn: Date | null;
  entregadoEn: Date | null;
  canceladoEn: Date | null;
  motivoCancelacion: string | null;
  pago: {
    metodo: MetodoPago;
    momento: MomentoPago;
    estado: EstadoPago;
    monto: number;
  } | null;
  items: Array<{
    nombre: string;
    presentacion: string;
    cantidad: number;
    ingredientesRemovidos: string[];
    adicionales: Array<{ nombre: string; precio: number }>;
    observaciones: string | null;
    subtotal: number;
  }>;
}

export function mapPagoView(p: Pedido['payments'][number]): PagoView {
  return {
    id: p.id,
    metodo: p.metodo,
    momento: p.momento,
    estado: p.estado,
    monto: p.monto,
    referenciaYape: p.referenciaYape,
    motivoAnulacion: p.motivoAnulacion,
    motivoDevolucion: p.motivoDevolucion,
    confirmadoPorNombre: p.confirmadoPorNombre,
    confirmadoEn: p.confirmadoEn,
    devueltoEn: p.devueltoEn,
    creadoEn: p.creadoEn,
  };
}

export function mapPedidoOperativoView(pedido: Pedido): PedidoOperativoView {
  const pagoActivo = pedido.obtenerPagoActivo();
  return {
    id: pedido.id,
    codigo: pedido.codigo,
    origen: pedido.origen,
    modalidad: pedido.modalidad,
    estado: pedido.estado,
    clienteNombre: pedido.clienteNombreSnapshot,
    clienteCelular: pedido.clienteCelularSnapshot,
    direccion: pedido.direccionSnapshot,
    referencia: pedido.referenciaSnapshot,
    mesa: pedido.mesa,
    total: pedido.total,
    modificadoParaCocina: pedido.modificadoParaCocina,
    notaModificacion: pedido.notaModificacion,
    requiereAjustePago: pedido.requiereAjustePago,
    motivoCancelacion: pedido.motivoCancelacion,
    canceladoPorNombre: pedido.canceladoPorNombre,
    creadoEn: pedido.creadoEn,
    confirmadoEn: pedido.confirmadoEn,
    enPreparacionEn: pedido.enPreparacionEn,
    listoEn: pedido.listoEn,
    entregadoEn: pedido.entregadoEn,
    canceladoEn: pedido.canceladoEn,
    pagoActivo: pagoActivo ? mapPagoView(pagoActivo) : null,
    items: pedido.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      presentationId: item.presentationId,
      categoryId: item.categoryId,
      nombreSnapshot: item.nombreSnapshot,
      presentacionSnapshot: item.presentacionSnapshot,
      precioBaseSnapshot: item.precioBaseSnapshot,
      ingredientesRemovidos: item.ingredientesRemovidos,
      adicionalesSnapshot: item.adicionalesSnapshot,
      observaciones: item.observaciones,
      cantidad: item.cantidad,
      precioUnitarioSnapshot: item.precioUnitarioSnapshot,
      subtotal: item.subtotal,
    })),
  };
}

/**
 * Vista pública de seguimiento (RN-32): oculta dirección y referencia exacta del cliente.
 */
export function mapPedidoSeguimientoPublicoView(
  pedido: Pedido,
): PedidoSeguimientoPublicoView {
  const pago = pedido.obtenerPagoActivo() ?? pedido.payments[0] ?? null;
  return {
    codigo: pedido.codigo,
    estado: pedido.estado,
    modalidad: pedido.modalidad,
    origen: pedido.origen,
    clienteNombre: pedido.clienteNombreSnapshot,
    total: pedido.total,
    creadoEn: pedido.creadoEn,
    confirmadoEn: pedido.confirmadoEn,
    enPreparacionEn: pedido.enPreparacionEn,
    listoEn: pedido.listoEn,
    entregadoEn: pedido.entregadoEn,
    canceladoEn: pedido.canceladoEn,
    motivoCancelacion: pedido.motivoCancelacion,
    pago: pago
      ? {
          metodo: pago.metodo,
          momento: pago.momento,
          estado: pago.estado,
          monto: pago.monto,
        }
      : null,
    items: pedido.items.map((item) => ({
      nombre: item.nombreSnapshot,
      presentacion: item.presentacionSnapshot,
      cantidad: item.cantidad,
      ingredientesRemovidos: item.ingredientesRemovidos,
      adicionales: item.adicionalesSnapshot.map((a) => ({
        nombre: a.nombre,
        precio: a.precio,
      })),
      observaciones: item.observaciones,
      subtotal: item.subtotal,
    })),
  };
}
