import {
  EstadoPago,
  EstadoPedido,
  MetodoPago,
  ModalidadAtencion,
  MomentoPago,
  OrigenPedido,
} from '@lajulita/shared-contracts';
import { Prisma } from '.prisma/client-pedidos';
import { ClienteOperativo } from '../../domain/entities/cliente-operativo.entity';
import { AdicionalSnapshot, ItemPedido } from '../../domain/entities/item-pedido.vo';
import { Pago } from '../../domain/entities/pago.entity';
import { Pedido } from '../../domain/entities/pedido.entity';

export type OrderWithRelations = Prisma.OrderGetPayload<{
  include: { items: true; payments: true; auditLogs: true };
}>;

export function mapOrderToDomain(row: OrderWithRelations): Pedido {
  const items = row.items.map((i) =>
    ItemPedido.rehidratar({
      id: i.id,
      productId: i.productId,
      presentationId: i.presentationId,
      categoryId: i.categoryId,
      nombreSnapshot: i.nombreSnapshot,
      presentacionSnapshot: i.presentacionSnapshot,
      precioBaseSnapshot: Number(i.precioBaseSnapshot),
      ingredientesRemovidos: i.ingredientesRemovidos,
      adicionalesSnapshot: (i.adicionalesSnapshot as unknown as AdicionalSnapshot[]) ?? [],
      observaciones: i.observaciones,
      cantidad: i.cantidad,
      precioUnitarioSnapshot: Number(i.precioUnitarioSnapshot),
      subtotal: Number(i.subtotal),
    }),
  );

  const payments = row.payments.map(
    (p) =>
      new Pago({
        id: p.id,
        metodo: p.metodo as MetodoPago,
        momento: p.momento as MomentoPago,
        estado: p.estado as EstadoPago,
        monto: Number(p.monto),
        referenciaYape: p.referenciaYape,
        motivoAnulacion: p.motivoAnulacion,
        motivoDevolucion: p.motivoDevolucion,
        registradoPorId: p.registradoPorId,
        confirmadoPorId: p.confirmadoPorId,
        confirmadoPorNombre: p.confirmadoPorNombre,
        confirmadoEn: p.confirmadoEn,
        devueltoEn: p.devueltoEn,
        creadoEn: p.creadoEn,
      }),
  );

  const auditLogs = row.auditLogs.map((a) => ({
    id: a.id,
    accion: a.accion,
    estadoOrigen: a.estadoOrigen,
    estadoDestino: a.estadoDestino,
    usuarioId: a.usuarioId,
    usuarioNombre: a.usuarioNombre,
    motivo: a.motivo,
    detalle: a.detalle,
    ocurridoEn: a.ocurridoEn,
  }));

  return new Pedido({
    id: row.id,
    codigo: row.codigo,
    customerProfileId: row.customerProfileId,
    origen: row.origen as OrigenPedido,
    modalidad: row.modalidad as ModalidadAtencion,
    estado: row.estado as EstadoPedido,
    clienteNombreSnapshot: row.clienteNombreSnapshot,
    clienteCelularSnapshot: row.clienteCelularSnapshot,
    direccionSnapshot: row.direccionSnapshot,
    referenciaSnapshot: row.referenciaSnapshot,
    mesa: row.mesa,
    total: Number(row.total),
    modificadoParaCocina: row.modificadoParaCocina,
    notaModificacion: row.notaModificacion,
    requiereAjustePago: row.requiereAjustePago,
    motivoCancelacion: row.motivoCancelacion,
    canceladoPorId: row.canceladoPorId,
    canceladoPorNombre: row.canceladoPorNombre,
    creadoEn: row.creadoEn,
    confirmadoEn: row.confirmadoEn,
    enPreparacionEn: row.enPreparacionEn,
    listoEn: row.listoEn,
    entregadoEn: row.entregadoEn,
    canceladoEn: row.canceladoEn,
    items,
    payments,
    auditLogs,
  });
}

export function mapCustomerProfileToDomain(row: {
  id: string;
  celular: string;
  nombre: string;
  ultimaDireccion: string | null;
  ultimaReferencia: string | null;
  anonimizado: boolean;
  updatedAt: Date;
}): ClienteOperativo {
  return new ClienteOperativo({
    id: row.id,
    celular: row.celular,
    nombre: row.nombre,
    ultimaDireccion: row.ultimaDireccion,
    ultimaReferencia: row.ultimaReferencia,
    anonimizado: row.anonimizado,
    updatedAt: row.updatedAt,
  });
}
