import {
  EstadoPago,
  EstadoPedido,
  MetodoPago,
  ModalidadAtencion,
  MomentoPago,
  OrigenPedido,
  RolUsuario,
} from '@lajulita/shared-contracts';
import { PagoCommandsUseCases } from '../src/application/commands/pago-commands.use-cases';
import { PedidoCommandsUseCases } from '../src/application/commands/pedido-commands.use-cases';
import { PedidoQueriesUseCases } from '../src/application/queries/pedido-queries.use-cases';
import { ClienteOperativo } from '../src/domain/entities/cliente-operativo.entity';
import { Pedido } from '../src/domain/entities/pedido.entity';
import { DomainException } from '../src/domain/exceptions/domain.exception';
import {
  CatalogoQueryPort,
  ValidateCatalogItemInput,
  ValidatedCatalogResult,
} from '../src/domain/ports/catalogo-query.port';
import { PedidoEventPublisherPort } from '../src/domain/ports/pedido-event-publisher.port';
import {
  DashboardMetricsResult,
  HistorialPedidosFilter,
  PedidoRepositoryPort,
  UpsertClienteData,
} from '../src/domain/ports/pedido-repository.port';
import { ValidadorPagoResolver } from '../src/domain/strategy/validador-pago.strategy';
import { CatalogoHttpAdapter } from '../src/infrastructure/clients/catalogo-http.adapter';

class InMemoryPedidoRepository implements PedidoRepositoryPort {
  public orders: Pedido[] = [];
  public customers: Map<string, ClienteOperativo> = new Map();
  private seq = 1;

  async nextOrderCode(): Promise<string> {
    const code = `JUL-${1000 + this.seq}`;
    this.seq += 1;
    return code;
  }

  async upsertCustomerProfile(data: UpsertClienteData): Promise<ClienteOperativo> {
    const existing = this.customers.get(data.celular);
    const profile = new ClienteOperativo({
      id: existing?.id ?? `cust-${this.customers.size + 1}`,
      celular: data.celular,
      nombre: data.nombre,
      ultimaDireccion: data.ultimaDireccion ?? existing?.ultimaDireccion ?? null,
      ultimaReferencia: data.ultimaReferencia ?? existing?.ultimaReferencia ?? null,
      anonimizado: false,
      updatedAt: new Date(),
    });
    this.customers.set(data.celular, profile);
    return profile;
  }

  async findCustomerHistory(celular: string) {
    return {
      profile: this.customers.get(celular) ?? null,
      orders: this.orders.filter((o) => o.clienteCelularSnapshot === celular),
    };
  }

  async anonymizeCustomer(celular: string): Promise<ClienteOperativo | null> {
    const existing = this.customers.get(celular);
    if (!existing) return null;
    const anon = new ClienteOperativo({
      id: existing.id,
      celular: existing.celular,
      nombre: 'Cliente Anonimizado',
      ultimaDireccion: null,
      ultimaReferencia: null,
      anonimizado: true,
      updatedAt: new Date(),
    });
    this.customers.set(celular, anon);
    return anon;
  }

  async saveNewOrder(pedido: Pedido): Promise<Pedido> {
    pedido.payments.forEach((p, idx) => {
      if (!p.id) {
        (p as { id?: string }).id = `pay-${pedido.codigo}-${idx + 1}`;
      }
    });
    this.orders.push(pedido);
    return pedido;
  }

  async saveOrderUpdate(pedido: Pedido): Promise<Pedido> {
    pedido.payments.forEach((p, idx) => {
      if (!p.id) {
        (p as { id?: string }).id = `pay-${pedido.codigo}-${idx + 1}`;
      }
    });
    const idx = this.orders.findIndex((o) => o.id === pedido.id);
    if (idx >= 0) this.orders[idx] = pedido;
    return pedido;
  }

  async findById(id: string): Promise<Pedido | null> {
    return this.orders.find((o) => o.id === id) ?? null;
  }

  async findByCodeAndPhone(codigo: string, celular: string): Promise<Pedido | null> {
    return (
      this.orders.find(
        (o) => o.codigo === codigo && o.clienteCelularSnapshot === celular,
      ) ?? null
    );
  }

  async findCashierInbox(): Promise<Pedido[]> {
    return this.orders.filter(
      (o) =>
        [
          EstadoPedido.PENDIENTE,
          EstadoPedido.CONFIRMADO,
          EstadoPedido.EN_PREPARACION,
          EstadoPedido.LISTO,
        ].includes(o.estado) ||
        (o.estado === EstadoPedido.ENTREGADO &&
          o.obtenerPagoActivo()?.estado === EstadoPago.PENDIENTE),
    );
  }

  async findKitchenQueue(): Promise<Pedido[]> {
    return this.orders
      .filter((o) =>
        [
          EstadoPedido.CONFIRMADO,
          EstadoPedido.EN_PREPARACION,
          EstadoPedido.LISTO,
        ].includes(o.estado),
      )
      .sort(
        (a, b) =>
          (a.confirmadoEn?.getTime() ?? 0) - (b.confirmadoEn?.getTime() ?? 0),
      );
  }

  async findHistory(filter: HistorialPedidosFilter) {
    const filtered = this.orders.filter(
      (o) =>
        (!filter.estado || o.estado === filter.estado) &&
        (!filter.celular || o.clienteCelularSnapshot === filter.celular),
    );
    return { items: filtered, total: filtered.length };
  }

  async getDashboardMetrics(
    desde: string,
    hasta: string,
  ): Promise<DashboardMetricsResult> {
    const valid = this.orders.filter((o) => o.estado !== EstadoPedido.CANCELADO);
    const ventasNetas = valid.reduce((acc, o) => {
      const confirmed = o.payments
        .filter((p) => p.estado === EstadoPago.CONFIRMADO)
        .reduce((s, p) => s + p.monto, 0);
      return acc + confirmed;
    }, 0);
    const devolucionesTotal = this.orders.reduce((acc, o) => {
      const refunded = o.payments
        .filter((p) => p.estado === EstadoPago.DEVUELTO)
        .reduce((s, p) => s + p.monto, 0);
      return acc + refunded;
    }, 0);
    const cancelaciones = this.orders
      .filter((o) => o.estado === EstadoPedido.CANCELADO)
      .map((o) => ({
        id: o.id,
        codigo: o.codigo,
        modalidad: o.modalidad,
        total: o.total,
        motivoCancelacion: o.motivoCancelacion,
        canceladoPorNombre: o.canceladoPorNombre,
        canceladoEn: o.canceladoEn,
        estadoPago: o.payments[0]?.estado ?? null,
      }));

    return {
      rango: { desde, hasta, zonaHoraria: 'America/Lima' },
      ventasNetas: Number(ventasNetas.toFixed(2)),
      totalPedidos: valid.length,
      ticketPromedio:
        valid.length > 0
          ? Number((ventasNetas / valid.length).toFixed(2))
          : 0,
      devolucionesTotal: Number(devolucionesTotal.toFixed(2)),
      totalCancelados: cancelaciones.length,
      ventasPorDia: [],
      top5Productos: [],
      porEstado: [],
      porModalidad: [],
      porMetodoPago: [],
      cancelaciones,
    };
  }
}

class FakeCatalogoPort implements CatalogoQueryPort {
  public abiertoAhora = true;
  public presentationPrice = 44;
  public addonPrice = 5;
  public unavailableIds = new Set<string>();
  public failWithServiceUnavailable = false;

  async validateItems(
    items: ValidateCatalogItemInput[],
  ): Promise<ValidatedCatalogResult> {
    if (this.failWithServiceUnavailable) {
      throw new DomainException(
        'SERVICE_UNAVAILABLE',
        'El catálogo no respondió dentro del tiempo límite.',
        'CATALOG_UNAVAILABLE',
      );
    }

    const validated = items.map((item) => {
      if (this.unavailableIds.has(item.presentationId)) {
        throw new DomainException(
          'CONFLICT',
          'Producto agotado temporalmente.',
          'PRODUCT_UNAVAILABLE',
        );
      }

      const addons = (item.addonIds ?? []).map((id) => ({
        id,
        nombre: 'Queso Mozzarella extra',
        precio: this.addonPrice,
      }));
      const unitWithAddons =
        this.presentationPrice + addons.reduce((a, b) => a + b.precio, 0);

      return {
        productId: item.productId ?? 'prod-la-julita',
        productNombre: 'La Julita',
        presentationId: item.presentationId,
        presentationNombre: 'Familiar (40cm)',
        categoryId: 'cat-pizzas',
        cantidad: item.cantidad,
        precioUnitario: this.presentationPrice,
        addons,
        subtotal: Number((unitWithAddons * item.cantidad).toFixed(2)),
      };
    });

    return {
      items: validated,
      subtotal: validated.reduce((acc, i) => acc + i.subtotal, 0),
      deliveryFee: 5,
      abiertoAhora: this.abiertoAhora,
    };
  }
}

class FakeEventPublisher implements PedidoEventPublisherPort {
  public events: Array<{ type: string; payload: unknown }> = [];
  public failOnPublish = false;

  private async record(type: string, payload: unknown) {
    if (this.failOnPublish) {
      throw new Error('RabbitMQ broker down');
    }
    this.events.push({ type, payload });
  }

  async publishOrderCreated(payload: unknown) {
    await this.record('order.created', payload);
  }
  async publishOrderConfirmed(payload: unknown) {
    await this.record('order.confirmed', payload);
  }
  async publishOrderModified(payload: unknown) {
    await this.record('order.modified', payload);
  }
  async publishOrderStateUpdated(payload: unknown) {
    await this.record('order.state_updated', payload);
  }
  async publishOrderCancelled(payload: unknown) {
    await this.record('order.cancelled', payload);
  }
}

const CAJERO_ACTOR = {
  id: 'usr-cajero',
  nombre: 'María Castro',
  rol: RolUsuario.CAJERO,
};

const COCINA_ACTOR = {
  id: 'usr-cocina',
  nombre: 'Pedro Quispe',
  rol: RolUsuario.COCINA,
};

const ADMIN_ACTOR = {
  id: 'usr-admin',
  nombre: 'Admin Principal',
  rol: RolUsuario.ADMIN,
};

describe('ms-pedidos Core Transaccional (Fase 3)', () => {
  let repo: InMemoryPedidoRepository;
  let catalogo: FakeCatalogoPort;
  let publisher: FakeEventPublisher;
  let commands: PedidoCommandsUseCases;
  let pagoCommands: PagoCommandsUseCases;
  let queries: PedidoQueriesUseCases;

  beforeEach(() => {
    repo = new InMemoryPedidoRepository();
    catalogo = new FakeCatalogoPort();
    publisher = new FakeEventPublisher();
    commands = new PedidoCommandsUseCases(repo, catalogo, publisher);
    pagoCommands = new PagoCommandsUseCases(repo);
    queries = new PedidoQueriesUseCases(repo);
  });

  it('T03 & T05: recalcula precios en servidor, admite exclusiones/observaciones sin costo y rechaza agotados', async () => {
    const order = await commands.crearPedidoWeb({
      modalidad: ModalidadAtencion.DELIVERY,
      clienteNombre: 'Ana Torres',
      clienteCelular: '987654321',
      direccion: 'Av. Benavides 450',
      referencia: 'Frente al parque',
      metodoPago: MetodoPago.YAPE,
      momentoPago: MomentoPago.ANTICIPADO,
      items: [
        {
          presentationId: 'pres-fam',
          cantidad: 2,
          addonIds: ['add-queso'],
          ingredientesRemovidos: ['Aceituna'],
          observaciones: 'Bien dorada y cortada en 8',
        },
      ],
    });

    // (44 + 5) * 2 = 98 (observaciones e ingredientes removidos sin variación de precio)
    expect(order.total).toBe(98);
    expect(order.items[0].precioUnitarioSnapshot).toBe(49);
    expect(order.items[0].ingredientesRemovidos).toEqual(['Aceituna']);
    expect(order.items[0].observaciones).toBe('Bien dorada y cortada en 8');

    catalogo.unavailableIds.add('pres-agotada');
    await expect(
      commands.crearPedidoWeb({
        modalidad: ModalidadAtencion.RECOJO,
        clienteNombre: 'Ana Torres',
        clienteCelular: '987654321',
        metodoPago: MetodoPago.YAPE,
        momentoPago: MomentoPago.ANTICIPADO,
        items: [{ presentationId: 'pres-agotada', cantidad: 1 }],
      }),
    ).rejects.toMatchObject({ kind: 'CONFLICT', code: 'PRODUCT_UNAVAILABLE' });
  });

  it('T04: snapshot histórico permanece intacto cuando suben los precios en catálogo', async () => {
    const previo = await commands.crearPedidoWeb({
      modalidad: ModalidadAtencion.RECOJO,
      clienteNombre: 'Carlos Ruiz',
      clienteCelular: '912345678',
      metodoPago: MetodoPago.YAPE,
      momentoPago: MomentoPago.ANTICIPADO,
      items: [{ presentationId: 'pres-fam', cantidad: 1 }],
    });
    expect(previo.total).toBe(44);

    // Sube el precio en catálogo
    catalogo.presentationPrice = 52;
    const nuevo = await commands.crearPedidoWeb({
      modalidad: ModalidadAtencion.RECOJO,
      clienteNombre: 'Carlos Ruiz',
      clienteCelular: '912345678',
      metodoPago: MetodoPago.YAPE,
      momentoPago: MomentoPago.ANTICIPADO,
      items: [{ presentationId: 'pres-fam', cantidad: 1 }],
    });

    const detallePrevio = await queries.detallePedido(previo.id);
    expect(detallePrevio.total).toBe(44);
    expect(nuevo.total).toBe(52);
  });

  it('T06: matriz de pagos Strategy (RN-22) valida combinaciones por modalidad', () => {
    expect(() =>
      ValidadorPagoResolver.validar(
        ModalidadAtencion.DELIVERY,
        MetodoPago.EFECTIVO,
        MomentoPago.ANTICIPADO,
      ),
    ).toThrow(DomainException);

    expect(() =>
      ValidadorPagoResolver.validar(
        ModalidadAtencion.DELIVERY,
        MetodoPago.YAPE,
        MomentoPago.AL_RECOGER,
      ),
    ).toThrow(DomainException);

    expect(() =>
      ValidadorPagoResolver.validar(
        ModalidadAtencion.DELIVERY,
        MetodoPago.YAPE,
        MomentoPago.ANTICIPADO,
      ),
    ).not.toThrow();

    expect(() =>
      ValidadorPagoResolver.validar(
        ModalidadAtencion.RECOJO,
        MetodoPago.EFECTIVO,
        MomentoPago.ANTICIPADO,
        OrigenPedido.WEB,
      ),
    ).toThrow(DomainException);

    expect(() =>
      ValidadorPagoResolver.validar(
        ModalidadAtencion.RECOJO,
        MetodoPago.EFECTIVO,
        MomentoPago.AL_RECOGER,
        OrigenPedido.TELEFONO,
      ),
    ).toThrow(DomainException);

    expect(() =>
      ValidadorPagoResolver.validar(
        ModalidadAtencion.RECOJO,
        MetodoPago.YAPE,
        MomentoPago.ANTICIPADO,
        OrigenPedido.WHATSAPP,
      ),
    ).not.toThrow();

    expect(() =>
      ValidadorPagoResolver.validar(
        ModalidadAtencion.RECOJO,
        MetodoPago.EFECTIVO,
        MomentoPago.ANTICIPADO,
        OrigenPedido.LOCAL,
      ),
    ).not.toThrow();

    expect(() =>
      ValidadorPagoResolver.validar(
        ModalidadAtencion.EN_LOCAL,
        MetodoPago.EFECTIVO,
        MomentoPago.AL_FINALIZAR_CONSUMO,
        OrigenPedido.LOCAL,
      ),
    ).not.toThrow();
  });

  it('T07: bloquea pase a cocina si el pago es ANTICIPADO y sigue PENDIENTE (RN-23)', async () => {
    const order = await commands.crearPedidoWeb({
      modalidad: ModalidadAtencion.DELIVERY,
      clienteNombre: 'Lucía Vega',
      clienteCelular: '955112233',
      direccion: 'Calle Lima 200',
      referencia: 'Portón marrón',
      metodoPago: MetodoPago.YAPE,
      momentoPago: MomentoPago.ANTICIPADO,
      items: [{ presentationId: 'pres-fam', cantidad: 1 }],
    });

    await expect(
      commands.confirmarPedido(order.id, CAJERO_ACTOR),
    ).rejects.toMatchObject({
      kind: 'CONFLICT',
      code: 'PAYMENT_REQUIRED_BEFORE_KITCHEN',
    });

    await pagoCommands.confirmarPago(order.id, 'OP-998877', CAJERO_ACTOR);
    const confirmado = await commands.confirmarPedido(order.id, CAJERO_ACTOR);
    expect(confirmado.estado).toBe(EstadoPedido.CONFIRMADO);
  });

  it('T08: máquina State prohíbe saltos de etapa, controla cancelación por rol y soporta reversión ADMIN', async () => {
    const order = await commands.crearPedidoCaja(
      {
        origen: OrigenPedido.WHATSAPP,
        modalidad: ModalidadAtencion.RECOJO,
        clienteNombre: 'Mario Díaz',
        clienteCelular: '944556677',
        metodoPago: MetodoPago.YAPE,
        momentoPago: MomentoPago.ANTICIPADO,
        pagoConfirmadoInmediato: true,
        confirmarInmediato: true,
        items: [{ presentationId: 'pres-fam', cantidad: 1 }],
      },
      CAJERO_ACTOR,
    );

    expect(order.estado).toBe(EstadoPedido.CONFIRMADO);

    // Prohibido saltar a LISTO sin pasar por EN_PREPARACION
    await expect(
      commands.marcarListo(order.id, COCINA_ACTOR),
    ).rejects.toMatchObject({
      kind: 'CONFLICT',
      code: 'INVALID_STATE_TRANSITION',
    });

    await commands.iniciarPreparacion(order.id, COCINA_ACTOR);

    // CAJERO no puede cancelar en EN_PREPARACION (RN-11)
    await expect(
      commands.cancelarPedido(order.id, 'Cliente desistió', CAJERO_ACTOR),
    ).rejects.toMatchObject({ kind: 'FORBIDDEN' });

    // ADMIN puede revertir 1 paso atrás con motivo (RF-34)
    const revertido = await commands.revertirEstadoPedido(
      order.id,
      'Toque accidental en pantalla táctil',
      ADMIN_ACTOR,
    );
    expect(revertido.estado).toBe(EstadoPedido.CONFIRMADO);

    // Avanzar y cancelar por ADMIN en LISTO
    await commands.iniciarPreparacion(order.id, COCINA_ACTOR);
    await commands.marcarListo(order.id, COCINA_ACTOR);
    const cancelado = await commands.cancelarPedido(
      order.id,
      'Falta de insumo crítico',
      ADMIN_ACTOR,
    );
    expect(cancelado.estado).toBe(EstadoPedido.CANCELADO);

    // CANCELADO es irreversible (RN-05)
    await expect(
      commands.revertirEstadoPedido(order.id, 'Intentar reabrir', ADMIN_ACTOR),
    ).rejects.toMatchObject({
      kind: 'CONFLICT',
      code: 'ORDER_CANCELLED_IRREVERSIBLE',
    });
  });

  it('T09: permite entregar con pago PENDIENTE en EN_LOCAL + AL_FINALIZAR_CONSUMO y rechaza cobro diferido remoto en RECOJO', async () => {
    const salonOrder = await commands.crearPedidoCaja(
      {
        origen: OrigenPedido.LOCAL,
        modalidad: ModalidadAtencion.EN_LOCAL,
        mesa: 'Mesa 4',
        metodoPago: MetodoPago.EFECTIVO,
        momentoPago: MomentoPago.AL_FINALIZAR_CONSUMO,
        confirmarInmediato: true,
        items: [{ presentationId: 'pres-fam', cantidad: 1 }],
      },
      CAJERO_ACTOR,
    );

    await commands.iniciarPreparacion(salonOrder.id, COCINA_ACTOR);
    await commands.marcarListo(salonOrder.id, COCINA_ACTOR);

    const servido = await commands.entregarPedido(salonOrder.id, CAJERO_ACTOR);
    expect(servido.estado).toBe(EstadoPedido.ENTREGADO);
    expect(servido.pagoActivo?.estado).toBe(EstadoPago.PENDIENTE);

    // Sigue en bandeja de caja en sección porCobrarEnSalon
    const inbox = await queries.bandejaCaja();
    expect(inbox.porCobrarEnSalon.some((p) => p.id === salonOrder.id)).toBe(true);

    // RECOJO por canal remoto exige YAPE + ANTICIPADO (no admite EFECTIVO AL_RECOGER)
    await expect(
      commands.crearPedidoCaja(
        {
          origen: OrigenPedido.TELEFONO,
          modalidad: ModalidadAtencion.RECOJO,
          clienteNombre: 'Sofía Paz',
          clienteCelular: '933221100',
          metodoPago: MetodoPago.EFECTIVO,
          momentoPago: MomentoPago.AL_RECOGER,
          confirmarInmediato: false,
          items: [{ presentationId: 'pres-fam', cantidad: 1 }],
        },
        CAJERO_ACTOR,
      ),
    ).rejects.toMatchObject({
      kind: 'BAD_REQUEST',
      code: 'INVALID_PAYMENT_COMBINATION',
    });
  });

  it('T10: pedido cancelado con pago DEVUELTO no suma en ventas netas del Dashboard', async () => {
    const orderCobrado = await commands.crearPedidoWeb({
      modalidad: ModalidadAtencion.DELIVERY,
      clienteNombre: 'Luis Mora',
      clienteCelular: '966778899',
      direccion: 'Av. Grau 120',
      referencia: 'Al lado de botica',
      metodoPago: MetodoPago.YAPE,
      momentoPago: MomentoPago.ANTICIPADO,
      items: [{ presentationId: 'pres-fam', cantidad: 1 }],
    });
    await pagoCommands.confirmarPago(orderCobrado.id, 'OP-111', CAJERO_ACTOR);
    await commands.confirmarPedido(orderCobrado.id, CAJERO_ACTOR);

    const orderCancelado = await commands.crearPedidoWeb({
      modalidad: ModalidadAtencion.DELIVERY,
      clienteNombre: 'Elena Cruz',
      clienteCelular: '977889900',
      direccion: 'Jr. Ica 330',
      referencia: 'Casa esquina',
      metodoPago: MetodoPago.YAPE,
      momentoPago: MomentoPago.ANTICIPADO,
      items: [{ presentationId: 'pres-fam', cantidad: 2 }],
    });
    await pagoCommands.confirmarPago(orderCancelado.id, 'OP-222', CAJERO_ACTOR);
    await commands.confirmarPedido(orderCancelado.id, CAJERO_ACTOR);
    await commands.cancelarPedido(orderCancelado.id, 'Cliente solicitó cancelación', CAJERO_ACTOR);
    await pagoCommands.registrarDevolucion(
      orderCancelado.id,
      'Yape devuelto al número origen',
      CAJERO_ACTOR,
    );

    const dashboard = await queries.dashboardIndicadores('2026-12-01', '2026-12-31');
    expect(dashboard.ventasNetas).toBe(44);
    expect(dashboard.devolucionesTotal).toBe(88);
    expect(dashboard.totalCancelados).toBe(1);
    expect(dashboard.cancelaciones[0].estadoPago).toBe(EstadoPago.DEVUELTO);
  });

  it('T11: fallo seguro (503 SERVICE_UNAVAILABLE) si ms-catalogo falla o excede timeout', async () => {
    catalogo.failWithServiceUnavailable = true;

    await expect(
      commands.crearPedidoWeb({
        modalidad: ModalidadAtencion.RECOJO,
        clienteNombre: 'Pedro León',
        clienteCelular: '911223344',
        metodoPago: MetodoPago.YAPE,
        momentoPago: MomentoPago.ANTICIPADO,
        items: [{ presentationId: 'pres-fam', cantidad: 1 }],
      }),
    ).rejects.toMatchObject({
      kind: 'SERVICE_UNAVAILABLE',
      code: 'CATALOG_UNAVAILABLE',
    });
    expect(repo.orders).toHaveLength(0);

    // También verifica el adaptador HTTP real frente a error de red / timeout
    const originalFetch = global.fetch;
    global.fetch = jest.fn().mockRejectedValue(new Error('ETIMEDOUT'));
    try {
      const adapter = new CatalogoHttpAdapter();
      await expect(
        adapter.validateItems([{ presentationId: 'pres-fam', cantidad: 1 }]),
      ).rejects.toMatchObject({
        kind: 'SERVICE_UNAVAILABLE',
        code: 'CATALOG_UNAVAILABLE',
      });
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('T12: resiliencia ante caída de RabbitMQ/notificaciones (RN-43)', async () => {
    publisher.failOnPublish = true;

    const order = await commands.crearPedidoWeb({
      modalidad: ModalidadAtencion.RECOJO,
      clienteNombre: 'Rosa Chávez',
      clienteCelular: '@rosa_chavez',
      metodoPago: MetodoPago.YAPE,
      momentoPago: MomentoPago.ANTICIPADO,
      items: [{ presentationId: 'pres-fam', cantidad: 1 }],
    });

    await pagoCommands.confirmarPago(order.id, 'OP-9911', CAJERO_ACTOR);
    const confirmado = await commands.confirmarPedido(order.id, CAJERO_ACTOR);
    expect(confirmado.estado).toBe(EstadoPedido.CONFIRMADO);
    expect(confirmado.clienteCelular).toBe('@rosa_chavez');
  });

  it('RN-25, RN-10, RN-32 y RN-46: anulación de pago, edición con alerta a cocina, tracking por @usuario sin dirección y horario cerrado', async () => {
    // RN-46: rechazo fuera de horario en web
    catalogo.abiertoAhora = false;
    await expect(
      commands.crearPedidoWeb({
        modalidad: ModalidadAtencion.RECOJO,
        clienteNombre: 'Cliente Nocturno',
        clienteCelular: '988112233',
        metodoPago: MetodoPago.YAPE,
        momentoPago: MomentoPago.ANTICIPADO,
        items: [{ presentationId: 'pres-fam', cantidad: 1 }],
      }),
    ).rejects.toMatchObject({ kind: 'CONFLICT', code: 'BUSINESS_CLOSED' });

    catalogo.abiertoAhora = true;
    const salonOrder = await commands.crearPedidoCaja(
      {
        origen: OrigenPedido.LOCAL,
        modalidad: ModalidadAtencion.EN_LOCAL,
        clienteNombre: 'Jorge Quispe',
        mesa: 'Mesa 2',
        metodoPago: MetodoPago.YAPE,
        momentoPago: MomentoPago.AL_FINALIZAR_CONSUMO,
        items: [{ presentationId: 'pres-fam', cantidad: 1 }],
      },
      CAJERO_ACTOR,
    );

    // RN-25 / RN-50: anular pago PENDIENTE en salón y cambiar a EFECTIVO AL_FINALIZAR_CONSUMO
    const trasCambio = await pagoCommands.anularPagoPendiente(
      salonOrder.id,
      {
        motivo: 'Cliente pagará en efectivo al terminar',
        nuevoMetodo: MetodoPago.EFECTIVO,
        nuevoMomento: MomentoPago.AL_FINALIZAR_CONSUMO,
      },
      CAJERO_ACTOR,
    );
    expect(trasCambio.pagoActivo?.metodo).toBe(MetodoPago.EFECTIVO);

    await commands.confirmarPedido(salonOrder.id, CAJERO_ACTOR);

    // RN-10: editar en CONFIRMADO alerta a cocina y emite order.modified
    const editado = await commands.editarPedido(
      salonOrder.id,
      {
        items: [{ presentationId: 'pres-fam', cantidad: 2 }],
        notaModificacion: 'Agregó una pizza adicional',
      },
      CAJERO_ACTOR,
    );
    expect(editado.total).toBe(88);
    expect(editado.modificadoParaCocina).toBe(true);
    expect(publisher.events.some((e) => e.type === 'order.modified')).toBe(true);

    // RN-32: seguimiento acepta usuario de WhatsApp exacto (@jorge_quispe) y oculta dirección
    const webOrder = await commands.crearPedidoWeb({
      modalidad: ModalidadAtencion.DELIVERY,
      clienteNombre: 'Jorge Quispe',
      clienteCelular: 'jorge_quispe',
      direccion: 'Av. Principal 100',
      referencia: 'Casa crema',
      metodoPago: MetodoPago.YAPE,
      momentoPago: MomentoPago.ANTICIPADO,
      items: [{ presentationId: 'pres-fam', cantidad: 1 }],
    });

    const tracking = await queries.seguimientoPublico(webOrder.codigo, '@jorge_quispe');
    expect(tracking.codigo).toBe(webOrder.codigo);
    expect((tracking as unknown as Record<string, unknown>).direccion).toBeUndefined();
  });
});
