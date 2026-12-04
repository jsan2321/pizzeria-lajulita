import { EstadoPago, EstadoPedido } from '@lajulita/shared-contracts';
import { DomainException } from '../../domain/exceptions/domain.exception';
import {
  DashboardMetricsResult,
  HistorialPedidosFilter,
  PedidoRepositoryPort,
} from '../../domain/ports/pedido-repository.port';
import { CelularPeruano, CodigoPedido } from '../../domain/value-objects/pedido.vos';
import {
  mapPagoView,
  mapPedidoOperativoView,
  mapPedidoSeguimientoPublicoView,
  PedidoOperativoView,
  PedidoSeguimientoPublicoView,
} from '../dto/pedido-app.dto';

export class PedidoQueriesUseCases {
  constructor(private readonly pedidoRepo: PedidoRepositoryPort) {}

  async seguimientoPublico(
    codigoRaw: string,
    celularRaw: string,
  ): Promise<PedidoSeguimientoPublicoView> {
    const codigo = CodigoPedido.crear(codigoRaw).valor;
    const celular = CelularPeruano.crear(celularRaw).valor;

    const pedido = await this.pedidoRepo.findByCodeAndPhone(codigo, celular);
    if (!pedido) {
      throw new DomainException(
        'NOT_FOUND',
        'No encontramos un pedido que coincida con ese código y número celular.',
        'ORDER_TRACKING_NOT_FOUND',
      );
    }

    return mapPedidoSeguimientoPublicoView(pedido);
  }

  async bandejaCaja(): Promise<{
    totalActivos: number;
    pendientesConfirmacion: PedidoOperativoView[];
    enCocina: PedidoOperativoView[];
    listosParaEntrega: PedidoOperativoView[];
    porCobrarEnSalon: PedidoOperativoView[];
  }> {
    const activos = await this.pedidoRepo.findCashierInbox();
    const views = activos.map(mapPedidoOperativoView);

    return {
      totalActivos: views.length,
      pendientesConfirmacion: views.filter(
        (p) => p.estado === EstadoPedido.PENDIENTE,
      ),
      enCocina: views.filter(
        (p) =>
          p.estado === EstadoPedido.CONFIRMADO ||
          p.estado === EstadoPedido.EN_PREPARACION,
      ),
      listosParaEntrega: views.filter((p) => p.estado === EstadoPedido.LISTO),
      porCobrarEnSalon: views.filter(
        (p) =>
          p.estado === EstadoPedido.ENTREGADO &&
          p.pagoActivo?.estado === EstadoPago.PENDIENTE,
      ),
    };
  }

  async colaCocina(): Promise<PedidoOperativoView[]> {
    const cola = await this.pedidoRepo.findKitchenQueue();
    return cola.map(mapPedidoOperativoView);
  }

  async historialPedidos(filter: HistorialPedidosFilter) {
    const { items, total } = await this.pedidoRepo.findHistory(filter);
    return {
      items: items.map(mapPedidoOperativoView),
      total,
      page: filter.page,
      limit: filter.limit,
    };
  }

  async detallePedido(orderId: string) {
    const pedido = await this.pedidoRepo.findById(orderId);
    if (!pedido) {
      throw new DomainException(
        'NOT_FOUND',
        `Pedido no encontrado: ${orderId}`,
        'ORDER_NOT_FOUND',
      );
    }

    return {
      ...mapPedidoOperativoView(pedido),
      pagos: pedido.payments.map(mapPagoView),
      auditoria: pedido.auditLogs,
    };
  }

  async historialCliente(celularRaw: string) {
    const celular = CelularPeruano.crear(celularRaw).valor;
    const { profile, orders } = await this.pedidoRepo.findCustomerHistory(celular);

    return {
      cliente: profile,
      totalPedidos: orders.length,
      pedidos: orders.map(mapPedidoOperativoView),
    };
  }

  async anonimizarCliente(celularRaw: string) {
    const celular = CelularPeruano.crear(celularRaw).valor;
    const updated = await this.pedidoRepo.anonymizeCustomer(celular);
    if (!updated) {
      throw new DomainException(
        'NOT_FOUND',
        'No se encontró ficha de cliente para el celular indicado.',
        'CUSTOMER_NOT_FOUND',
      );
    }
    return updated;
  }

  async dashboardIndicadores(
    desde?: string,
    hasta?: string,
  ): Promise<DashboardMetricsResult> {
    const hoyLima = obtenerFechaLimaISO(new Date());
    const rangoDesde = validarFechaISO(desde ?? hoyLima);
    const rangoHasta = validarFechaISO(hasta ?? hoyLima);

    if (rangoDesde > rangoHasta) {
      throw new DomainException(
        'BAD_REQUEST',
        'La fecha inicial no puede ser mayor que la fecha final.',
        'INVALID_DATE_RANGE',
      );
    }

    return this.pedidoRepo.getDashboardMetrics(rangoDesde, rangoHasta);
  }
}

export function obtenerFechaLimaISO(date: Date): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date);
}

function validarFechaISO(fecha: string): string {
  const limpio = fecha.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(limpio)) {
    throw new DomainException(
      'BAD_REQUEST',
      'Las fechas deben tener el formato YYYY-MM-DD.',
      'INVALID_DATE_FORMAT',
    );
  }
  return limpio;
}
