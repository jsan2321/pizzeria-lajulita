import { Injectable } from '@nestjs/common';
import {
  EstadoPago,
  EstadoPedido,
  ModalidadAtencion,
} from '@lajulita/shared-contracts';
import {
  EstadoPagoDb,
  EstadoPedidoDb,
  MetodoPagoDb,
  ModalidadAtencionDb,
  MomentoPagoDb,
  OrigenPedidoDb,
  Prisma,
} from '.prisma/client-pedidos';
import { ClienteOperativo } from '../../domain/entities/cliente-operativo.entity';
import { Pedido } from '../../domain/entities/pedido.entity';
import { DomainException } from '../../domain/exceptions/domain.exception';
import {
  DashboardMetricsResult,
  HistorialPedidosFilter,
  PedidoRepositoryPort,
  UpsertClienteData,
} from '../../domain/ports/pedido-repository.port';
import { CodigoPedido } from '../../domain/value-objects/pedido.vos';
import {
  mapCustomerProfileToDomain,
  mapOrderToDomain,
} from './prisma-pedido.mapper';
import { PrismaService } from './prisma.service';

const ORDER_INCLUDE = {
  items: true,
  payments: { orderBy: { creadoEn: 'asc' as const } },
  auditLogs: { orderBy: { ocurridoEn: 'asc' as const } },
};

@Injectable()
export class PrismaPedidoRepository implements PedidoRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async nextOrderCode(): Promise<string> {
    const result = await this.prisma.$queryRaw<Array<{ seq: number }>>`
      SELECT nextval(pg_get_serial_sequence('orders', 'correlativo'))::int AS seq
    `;
    const seq = result[0]?.seq ?? Math.floor(Date.now() % 100000);
    return CodigoPedido.desdeCorrelativo(seq).valor;
  }

  async upsertCustomerProfile(
    data: UpsertClienteData,
  ): Promise<ClienteOperativo> {
    const row = await this.prisma.customerProfile.upsert({
      where: { celular: data.celular },
      create: {
        celular: data.celular,
        nombre: data.nombre,
        ultimaDireccion: data.ultimaDireccion ?? null,
        ultimaReferencia: data.ultimaReferencia ?? null,
        anonimizado: false,
      },
      update: {
        nombre: data.nombre,
        ...(data.ultimaDireccion !== undefined
          ? { ultimaDireccion: data.ultimaDireccion }
          : {}),
        ...(data.ultimaReferencia !== undefined
          ? { ultimaReferencia: data.ultimaReferencia }
          : {}),
        anonimizado: false,
      },
    });
    return mapCustomerProfileToDomain(row);
  }

  async findCustomerHistory(
    celular: string,
  ): Promise<{ profile: ClienteOperativo | null; orders: Pedido[] }> {
    const [profileRow, orderRows] = await Promise.all([
      this.prisma.customerProfile.findUnique({ where: { celular } }),
      this.prisma.order.findMany({
        where: { clienteCelularSnapshot: celular },
        include: ORDER_INCLUDE,
        orderBy: { creadoEn: 'desc' },
        take: 30,
      }),
    ]);

    return {
      profile: profileRow ? mapCustomerProfileToDomain(profileRow) : null,
      orders: orderRows.map(mapOrderToDomain),
    };
  }

  async anonymizeCustomer(celular: string): Promise<ClienteOperativo | null> {
    const existing = await this.prisma.customerProfile.findUnique({
      where: { celular },
    });
    if (!existing) return null;

    const updated = await this.prisma.customerProfile.update({
      where: { celular },
      data: {
        nombre: 'Cliente Anonimizado',
        ultimaDireccion: null,
        ultimaReferencia: null,
        anonimizado: true,
      },
    });
    return mapCustomerProfileToDomain(updated);
  }

  async saveNewOrder(pedido: Pedido): Promise<Pedido> {
    const activeCount = pedido.payments.filter((p) => p.estaActivo).length;
    if (activeCount > 1) {
      throw new DomainException(
        'CONFLICT',
        'Un pedido no puede registrar más de un pago activo simultáneamente.',
        'DUPLICATE_ACTIVE_PAYMENT',
      );
    }

    const created = await this.prisma.$transaction(async (tx) => {
      return tx.order.create({
        data: {
          id: pedido.id,
          codigo: pedido.codigo,
          customerProfileId: pedido.customerProfileId,
          origen: pedido.origen as OrigenPedidoDb,
          modalidad: pedido.modalidad as ModalidadAtencionDb,
          estado: pedido.estado as EstadoPedidoDb,
          clienteNombreSnapshot: pedido.clienteNombreSnapshot,
          clienteCelularSnapshot: pedido.clienteCelularSnapshot,
          direccionSnapshot: pedido.direccionSnapshot,
          referenciaSnapshot: pedido.referenciaSnapshot,
          mesa: pedido.mesa,
          total: new Prisma.Decimal(pedido.total),
          modificadoParaCocina: pedido.modificadoParaCocina,
          notaModificacion: pedido.notaModificacion,
          requiereAjustePago: pedido.requiereAjustePago,
          motivoCancelacion: pedido.motivoCancelacion,
          canceladoPorId: pedido.canceladoPorId,
          canceladoPorNombre: pedido.canceladoPorNombre,
          creadoEn: pedido.creadoEn,
          confirmadoEn: pedido.confirmadoEn,
          enPreparacionEn: pedido.enPreparacionEn,
          listoEn: pedido.listoEn,
          entregadoEn: pedido.entregadoEn,
          canceladoEn: pedido.canceladoEn,
          items: {
            create: pedido.items.map((item) => ({
              productId: item.productId,
              presentationId: item.presentationId,
              categoryId: item.categoryId,
              nombreSnapshot: item.nombreSnapshot,
              presentacionSnapshot: item.presentacionSnapshot,
              precioBaseSnapshot: new Prisma.Decimal(item.precioBaseSnapshot),
              ingredientesRemovidos: item.ingredientesRemovidos,
              adicionalesSnapshot: item.adicionalesSnapshot as unknown as Prisma.InputJsonValue,
              observaciones: item.observaciones,
              cantidad: item.cantidad,
              precioUnitarioSnapshot: new Prisma.Decimal(
                item.precioUnitarioSnapshot,
              ),
              subtotal: new Prisma.Decimal(item.subtotal),
            })),
          },
          payments: {
            create: pedido.payments.map((p) => ({
              metodo: p.metodo as MetodoPagoDb,
              momento: p.momento as MomentoPagoDb,
              estado: p.estado as EstadoPagoDb,
              monto: new Prisma.Decimal(p.monto),
              referenciaYape: p.referenciaYape,
              motivoAnulacion: p.motivoAnulacion,
              motivoDevolucion: p.motivoDevolucion,
              registradoPorId: p.registradoPorId,
              confirmadoPorId: p.confirmadoPorId,
              confirmadoPorNombre: p.confirmadoPorNombre,
              confirmadoEn: p.confirmadoEn,
              devueltoEn: p.devueltoEn,
              creadoEn: p.creadoEn,
            })),
          },
          auditLogs: {
            create: pedido.pendingAuditLogs.map((a) => ({
              accion: a.accion,
              estadoOrigen: a.estadoOrigen,
              estadoDestino: a.estadoDestino,
              usuarioId: a.usuarioId,
              usuarioNombre: a.usuarioNombre,
              motivo: a.motivo,
              detalle: a.detalle,
              ocurridoEn: a.ocurridoEn,
            })),
          },
        },
        include: ORDER_INCLUDE,
      });
    });

    return mapOrderToDomain(created);
  }

  async saveOrderUpdate(pedido: Pedido, replaceItems: boolean): Promise<Pedido> {
    const activeCount = pedido.payments.filter((p) => p.estaActivo).length;
    if (activeCount > 1) {
      throw new DomainException(
        'CONFLICT',
        'Un pedido no puede tener más de un pago activo simultáneamente.',
        'DUPLICATE_ACTIVE_PAYMENT',
      );
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: pedido.id },
        data: {
          estado: pedido.estado as EstadoPedidoDb,
          clienteNombreSnapshot: pedido.clienteNombreSnapshot,
          clienteCelularSnapshot: pedido.clienteCelularSnapshot,
          direccionSnapshot: pedido.direccionSnapshot,
          referenciaSnapshot: pedido.referenciaSnapshot,
          mesa: pedido.mesa,
          total: new Prisma.Decimal(pedido.total),
          modificadoParaCocina: pedido.modificadoParaCocina,
          notaModificacion: pedido.notaModificacion,
          requiereAjustePago: pedido.requiereAjustePago,
          motivoCancelacion: pedido.motivoCancelacion,
          canceladoPorId: pedido.canceladoPorId,
          canceladoPorNombre: pedido.canceladoPorNombre,
          confirmadoEn: pedido.confirmadoEn,
          enPreparacionEn: pedido.enPreparacionEn,
          listoEn: pedido.listoEn,
          entregadoEn: pedido.entregadoEn,
          canceladoEn: pedido.canceladoEn,
        },
      });

      if (replaceItems) {
        await tx.orderItem.deleteMany({ where: { orderId: pedido.id } });
        await tx.orderItem.createMany({
          data: pedido.items.map((item) => ({
            orderId: pedido.id,
            productId: item.productId,
            presentationId: item.presentationId,
            categoryId: item.categoryId,
            nombreSnapshot: item.nombreSnapshot,
            presentacionSnapshot: item.presentacionSnapshot,
            precioBaseSnapshot: new Prisma.Decimal(item.precioBaseSnapshot),
            ingredientesRemovidos: item.ingredientesRemovidos,
            adicionalesSnapshot: item.adicionalesSnapshot as unknown as Prisma.InputJsonValue,
            observaciones: item.observaciones,
            cantidad: item.cantidad,
            precioUnitarioSnapshot: new Prisma.Decimal(item.precioUnitarioSnapshot),
            subtotal: new Prisma.Decimal(item.subtotal),
          })),
        });
      }

      for (const payment of pedido.payments) {
        if (payment.id) {
          await tx.payment.update({
            where: { id: payment.id },
            data: {
              estado: payment.estado as EstadoPagoDb,
              monto: new Prisma.Decimal(payment.monto),
              referenciaYape: payment.referenciaYape,
              motivoAnulacion: payment.motivoAnulacion,
              motivoDevolucion: payment.motivoDevolucion,
              confirmadoPorId: payment.confirmadoPorId,
              confirmadoPorNombre: payment.confirmadoPorNombre,
              confirmadoEn: payment.confirmadoEn,
              devueltoEn: payment.devueltoEn,
            },
          });
        } else {
          await tx.payment.create({
            data: {
              orderId: pedido.id,
              metodo: payment.metodo as MetodoPagoDb,
              momento: payment.momento as MomentoPagoDb,
              estado: payment.estado as EstadoPagoDb,
              monto: new Prisma.Decimal(payment.monto),
              referenciaYape: payment.referenciaYape,
              registradoPorId: payment.registradoPorId,
              confirmadoPorId: payment.confirmadoPorId,
              confirmadoPorNombre: payment.confirmadoPorNombre,
              confirmadoEn: payment.confirmadoEn,
              creadoEn: payment.creadoEn,
            },
          });
        }
      }

      // RN-09 / RNF-07: order_audit_logs es estrictamente append-only.
      if (pedido.pendingAuditLogs.length > 0) {
        await tx.orderAuditLog.createMany({
          data: pedido.pendingAuditLogs.map((a) => ({
            orderId: pedido.id,
            accion: a.accion,
            estadoOrigen: a.estadoOrigen,
            estadoDestino: a.estadoDestino,
            usuarioId: a.usuarioId,
            usuarioNombre: a.usuarioNombre,
            motivo: a.motivo,
            detalle: a.detalle,
            ocurridoEn: a.ocurridoEn,
          })),
        });
      }

      return tx.order.findUniqueOrThrow({
        where: { id: pedido.id },
        include: ORDER_INCLUDE,
      });
    });

    return mapOrderToDomain(updated);
  }

  async findById(id: string): Promise<Pedido | null> {
    const row = await this.prisma.order.findUnique({
      where: { id },
      include: ORDER_INCLUDE,
    });
    return row ? mapOrderToDomain(row) : null;
  }

  async findByCodeAndPhone(
    codigo: string,
    celular: string,
  ): Promise<Pedido | null> {
    const row = await this.prisma.order.findFirst({
      where: {
        codigo,
        clienteCelularSnapshot: celular,
      },
      include: ORDER_INCLUDE,
    });
    return row ? mapOrderToDomain(row) : null;
  }

  async findCashierInbox(): Promise<Pedido[]> {
    const rows = await this.prisma.order.findMany({
      where: {
        OR: [
          {
            estado: {
              in: [
                EstadoPedidoDb.PENDIENTE,
                EstadoPedidoDb.CONFIRMADO,
                EstadoPedidoDb.EN_PREPARACION,
                EstadoPedidoDb.LISTO,
              ],
            },
          },
          {
            estado: EstadoPedidoDb.ENTREGADO,
            payments: {
              some: { estado: EstadoPagoDb.PENDIENTE },
            },
          },
        ],
      },
      include: ORDER_INCLUDE,
      orderBy: { creadoEn: 'asc' },
    });
    return rows.map(mapOrderToDomain);
  }

  async findKitchenQueue(): Promise<Pedido[]> {
    // RN-07 & RN-08: Solo CONFIRMADO, EN_PREPARACION, LISTO ordenados FIFO por confirmadoEn ASC.
    const rows = await this.prisma.order.findMany({
      where: {
        estado: {
          in: [
            EstadoPedidoDb.CONFIRMADO,
            EstadoPedidoDb.EN_PREPARACION,
            EstadoPedidoDb.LISTO,
          ],
        },
      },
      include: ORDER_INCLUDE,
      orderBy: [{ confirmadoEn: 'asc' }, { creadoEn: 'asc' }],
    });
    return rows.map(mapOrderToDomain);
  }

  async findHistory(
    filter: HistorialPedidosFilter,
  ): Promise<{ items: Pedido[]; total: number }> {
    const where: Prisma.OrderWhereInput = {
      ...(filter.codigo
        ? { codigo: { contains: filter.codigo.trim().toUpperCase(), mode: 'insensitive' } }
        : {}),
      ...(filter.estado ? { estado: filter.estado as EstadoPedidoDb } : {}),
      ...(filter.modalidad
        ? { modalidad: filter.modalidad as ModalidadAtencionDb }
        : {}),
      ...(filter.origen ? { origen: filter.origen as OrigenPedidoDb } : {}),
      ...(filter.celular
        ? {
            OR: [
              { clienteCelularSnapshot: { contains: filter.celular.trim() } },
              {
                clienteNombreSnapshot: {
                  contains: filter.celular.trim(),
                  mode: 'insensitive',
                },
              },
            ],
          }
        : {}),
      ...(filter.estadoPago
        ? {
            payments: {
              some: { estado: filter.estadoPago as EstadoPagoDb },
            },
          }
        : {}),
    };

    if (filter.desde || filter.hasta) {
      where.creadoEn = {
        ...(filter.desde
          ? { gte: new Date(`${filter.desde}T00:00:00.000-05:00`) }
          : {}),
        ...(filter.hasta
          ? { lte: new Date(`${filter.hasta}T23:59:59.999-05:00`) }
          : {}),
      };
    }

    const skip = (filter.page - 1) * filter.limit;
    const [rows, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        include: ORDER_INCLUDE,
        orderBy: { creadoEn: 'desc' },
        skip,
        take: filter.limit,
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      items: rows.map(mapOrderToDomain),
      total,
    };
  }

  async getDashboardMetrics(
    desde: string,
    hasta: string,
  ): Promise<DashboardMetricsResult> {
    const [summaryRows, dailyRows, topRows, cancelledRows, stateRows, modalityRows, paymentMethodRows] = await Promise.all([
      this.prisma.$queryRaw<
        Array<{
          ventas_netas: number;
          total_pedidos: number;
          devoluciones_total: number;
        }>
      >`
        SELECT
          COALESCE(SUM(CASE WHEN o.estado <> 'CANCELADO' AND p.estado = 'CONFIRMADO' THEN p.monto ELSE 0 END), 0)::float8 AS ventas_netas,
          COUNT(DISTINCT CASE WHEN o.estado <> 'CANCELADO' THEN o.id END)::int AS total_pedidos,
          COALESCE(SUM(CASE WHEN p.estado = 'DEVUELTO' THEN p.monto ELSE 0 END), 0)::float8 AS devoluciones_total
        FROM orders o
        LEFT JOIN payments p ON p.order_id = o.id
        WHERE (o.creado_en AT TIME ZONE 'UTC' AT TIME ZONE 'America/Lima')::date BETWEEN ${desde}::date AND ${hasta}::date
      `,
      this.prisma.$queryRaw<
        Array<{ fecha: string; pedidos: number; total: number }>
      >`
        SELECT
          to_char(o.creado_en AT TIME ZONE 'UTC' AT TIME ZONE 'America/Lima', 'YYYY-MM-DD') AS fecha,
          COUNT(DISTINCT o.id)::int AS pedidos,
          COALESCE(SUM(CASE WHEN p.estado = 'CONFIRMADO' THEN p.monto ELSE 0 END), 0)::float8 AS total
        FROM orders o
        LEFT JOIN payments p ON p.order_id = o.id
        WHERE o.estado <> 'CANCELADO'
          AND (o.creado_en AT TIME ZONE 'UTC' AT TIME ZONE 'America/Lima')::date BETWEEN ${desde}::date AND ${hasta}::date
        GROUP BY 1
        ORDER BY 1 ASC
      `,
      this.prisma.$queryRaw<
        Array<{
          productId: string;
          nombre: string;
          cantidadTotal: number;
          ingresosTotal: number;
        }>
      >`
        SELECT
          oi.product_id AS "productId",
          oi.nombre_snapshot AS nombre,
          SUM(oi.cantidad)::int AS "cantidadTotal",
          SUM(oi.subtotal)::float8 AS "ingresosTotal"
        FROM order_items oi
        INNER JOIN orders o ON o.id = oi.order_id
        WHERE o.estado <> 'CANCELADO'
          AND (o.creado_en AT TIME ZONE 'UTC' AT TIME ZONE 'America/Lima')::date BETWEEN ${desde}::date AND ${hasta}::date
        GROUP BY oi.product_id, oi.nombre_snapshot
        ORDER BY "cantidadTotal" DESC, "ingresosTotal" DESC
        LIMIT 5
      `,
      this.prisma.order.findMany({
        where: {
          estado: EstadoPedidoDb.CANCELADO,
          creadoEn: {
            gte: new Date(`${desde}T00:00:00.000-05:00`),
            lte: new Date(`${hasta}T23:59:59.999-05:00`),
          },
        },
        include: {
          payments: { orderBy: { creadoEn: 'desc' } },
        },
        orderBy: { canceladoEn: 'desc' },
      }),
      this.prisma.$queryRaw<Array<{ estado: string; cantidad: number }>>`
        SELECT o.estado::text AS estado, COUNT(*)::int AS cantidad
        FROM orders o
        WHERE (o.creado_en AT TIME ZONE 'UTC' AT TIME ZONE 'America/Lima')::date BETWEEN ${desde}::date AND ${hasta}::date
        GROUP BY o.estado
      `,
      this.prisma.$queryRaw<
        Array<{ modalidad: string; pedidos: number; total: number }>
      >`
        SELECT
          o.modalidad::text AS modalidad,
          COUNT(DISTINCT o.id)::int AS pedidos,
          COALESCE(SUM(CASE WHEN p.estado = 'CONFIRMADO' THEN p.monto ELSE 0 END), 0)::float8 AS total
        FROM orders o
        LEFT JOIN payments p ON p.order_id = o.id
        WHERE o.estado <> 'CANCELADO'
          AND (o.creado_en AT TIME ZONE 'UTC' AT TIME ZONE 'America/Lima')::date BETWEEN ${desde}::date AND ${hasta}::date
        GROUP BY o.modalidad
      `,
      this.prisma.$queryRaw<
        Array<{ metodo: string; pagos: number; total: number }>
      >`
        SELECT
          p.metodo::text AS metodo,
          COUNT(*)::int AS pagos,
          COALESCE(SUM(p.monto), 0)::float8 AS total
        FROM payments p
        INNER JOIN orders o ON o.id = p.order_id
        WHERE o.estado <> 'CANCELADO'
          AND p.estado = 'CONFIRMADO'
          AND (o.creado_en AT TIME ZONE 'UTC' AT TIME ZONE 'America/Lima')::date BETWEEN ${desde}::date AND ${hasta}::date
        GROUP BY p.metodo
      `,
    ]);

    const summary = summaryRows[0] ?? {
      ventas_netas: 0,
      total_pedidos: 0,
      devoluciones_total: 0,
    };

    const ventasNetas = Number(summary.ventas_netas.toFixed(2));
    const totalPedidos = summary.total_pedidos;
    const ticketPromedio =
      totalPedidos > 0 ? Number((ventasNetas / totalPedidos).toFixed(2)) : 0;

    return {
      rango: { desde, hasta, zonaHoraria: 'America/Lima' },
      ventasNetas,
      totalPedidos,
      ticketPromedio,
      devolucionesTotal: Number(summary.devoluciones_total.toFixed(2)),
      totalCancelados: cancelledRows.length,
      ventasPorDia: dailyRows.map((d) => ({
        fecha: d.fecha,
        pedidos: d.pedidos,
        total: Number(d.total.toFixed(2)),
      })),
      top5Productos: topRows.map((t) => ({
        productId: t.productId,
        nombre: t.nombre,
        cantidadTotal: t.cantidadTotal,
        ingresosTotal: Number(t.ingresosTotal.toFixed(2)),
      })),
      porEstado: stateRows.map((s) => ({
        estado: s.estado as EstadoPedido,
        cantidad: s.cantidad,
      })),
      porModalidad: modalityRows.map((m) => ({
        modalidad: m.modalidad as ModalidadAtencion,
        pedidos: m.pedidos,
        total: Number(m.total.toFixed(2)),
      })),
      porMetodoPago: paymentMethodRows.map((pm) => ({
        metodo: pm.metodo,
        pagos: pm.pagos,
        total: Number(pm.total.toFixed(2)),
      })),
      cancelaciones: cancelledRows.map((c) => ({
        id: c.id,
        codigo: c.codigo,
        modalidad: c.modalidad as ModalidadAtencion,
        total: Number(c.total),
        motivoCancelacion: c.motivoCancelacion,
        canceladoPorNombre: c.canceladoPorNombre,
        canceladoEn: c.canceladoEn,
        estadoPago: (c.payments[0]?.estado as EstadoPago | undefined) ?? null,
      })),
    };
  }
}
