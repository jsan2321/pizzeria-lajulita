import {
  EstadoPago,
  EstadoPedido,
  MetodoPago,
  ModalidadAtencion,
  MomentoPago,
  OrigenPedido,
} from '@lajulita/shared-contracts';
import { DomainException } from '../exceptions/domain.exception';
import {
  ContextoTransicion,
  EstadoPedidoState,
  PagoActivoResumen,
  PedidoParaEstado,
} from '../state/estado-pedido.interface';
import { resolverEstadoPedido } from '../state/estado-pedido.factory';
import { ValidadorPagoResolver } from '../strategy/validador-pago.strategy';
import { CelularPeruano, Dinero } from '../value-objects/pedido.vos';
import { ItemPedido } from './item-pedido.vo';
import { Pago } from './pago.entity';

export interface AuditoriaEstadoEntry {
  id?: string;
  accion: string;
  estadoOrigen: string | null;
  estadoDestino: string | null;
  usuarioId: string | null;
  usuarioNombre: string;
  motivo: string | null;
  detalle: string | null;
  ocurridoEn: Date;
}

export interface PedidoProps {
  id: string;
  codigo: string;
  customerProfileId: string | null;
  origen: OrigenPedido;
  modalidad: ModalidadAtencion;
  estado: EstadoPedido;
  clienteNombreSnapshot: string;
  clienteCelularSnapshot: string | null;
  direccionSnapshot: string | null;
  referenciaSnapshot: string | null;
  mesa: string | null;
  total: number;
  modificadoParaCocina: boolean;
  notaModificacion: string | null;
  requiereAjustePago: boolean;
  motivoCancelacion: string | null;
  canceladoPorId: string | null;
  canceladoPorNombre: string | null;
  creadoEn: Date;
  confirmadoEn: Date | null;
  enPreparacionEn: Date | null;
  listoEn: Date | null;
  entregadoEn: Date | null;
  canceladoEn: Date | null;
  items: ItemPedido[];
  payments: Pago[];
  auditLogs?: AuditoriaEstadoEntry[];
}

export interface EditarPedidoParams {
  items: ItemPedido[];
  clienteNombre?: string;
  clienteCelular?: string | null;
  direccion?: string | null;
  referencia?: string | null;
  mesa?: string | null;
  notaModificacion?: string;
}

/**
 * Aggregate Root Pedido: protege ciclo de vida (State), snapshots, pagos (RN-50) y auditoría (RN-09).
 */
export class Pedido implements PedidoParaEstado {
  public readonly id: string;
  public readonly codigo: string;
  public customerProfileId: string | null;
  public readonly origen: OrigenPedido;
  public readonly modalidad: ModalidadAtencion;
  public estado: EstadoPedido;
  private stateHandler: EstadoPedidoState;

  public clienteNombreSnapshot: string;
  public clienteCelularSnapshot: string | null;
  public direccionSnapshot: string | null;
  public referenciaSnapshot: string | null;
  public mesa: string | null;
  public total: number;
  public modificadoParaCocina: boolean;
  public notaModificacion: string | null;
  public requiereAjustePago: boolean;
  public motivoCancelacion: string | null;
  public canceladoPorId: string | null;
  public canceladoPorNombre: string | null;

  public readonly creadoEn: Date;
  public confirmadoEn: Date | null;
  public enPreparacionEn: Date | null;
  public listoEn: Date | null;
  public entregadoEn: Date | null;
  public canceladoEn: Date | null;

  public items: ItemPedido[];
  public payments: Pago[];
  public readonly pendingAuditLogs: AuditoriaEstadoEntry[] = [];
  public readonly auditLogs: AuditoriaEstadoEntry[];

  constructor(props: PedidoProps) {
    if (!props.items.length) {
      throw new DomainException(
        'BAD_REQUEST',
        'Todo pedido debe contener al menos un ítem.',
        'EMPTY_ORDER_ITEMS',
      );
    }

    this.id = props.id;
    this.codigo = props.codigo;
    this.customerProfileId = props.customerProfileId;
    this.origen = props.origen;
    this.modalidad = props.modalidad;
    this.estado = props.estado;
    this.stateHandler = resolverEstadoPedido(props.estado);

    this.clienteNombreSnapshot = props.clienteNombreSnapshot;
    this.clienteCelularSnapshot = props.clienteCelularSnapshot;
    this.direccionSnapshot = props.direccionSnapshot;
    this.referenciaSnapshot = props.referenciaSnapshot;
    this.mesa = props.mesa;
    this.total = Dinero.de(props.total).valor;
    this.modificadoParaCocina = props.modificadoParaCocina;
    this.notaModificacion = props.notaModificacion;
    this.requiereAjustePago = props.requiereAjustePago;
    this.motivoCancelacion = props.motivoCancelacion;
    this.canceladoPorId = props.canceladoPorId;
    this.canceladoPorNombre = props.canceladoPorNombre;

    this.creadoEn = props.creadoEn;
    this.confirmadoEn = props.confirmadoEn;
    this.enPreparacionEn = props.enPreparacionEn;
    this.listoEn = props.listoEn;
    this.entregadoEn = props.entregadoEn;
    this.canceladoEn = props.canceladoEn;

    this.items = [...props.items];
    this.payments = [...props.payments];
    this.auditLogs = [...(props.auditLogs ?? [])];
  }

  static calcularTotalItems(items: ItemPedido[]): number {
    return items
      .reduce((acc, item) => acc.sumar(Dinero.de(item.subtotal)), Dinero.de(0))
      .valor;
  }

  obtenerPagoActivo(): Pago | null {
    return this.payments.find((p) => p.estaActivo) ?? null;
  }

  obtenerPagoActivoResumen(): PagoActivoResumen | null {
    const activo = this.obtenerPagoActivo();
    if (!activo) return null;
    return { momento: activo.momento, estado: activo.estado };
  }

  registrarAuditoriaInicial(entry: AuditoriaEstadoEntry): void {
    this.pendingAuditLogs.push(entry);
    this.auditLogs.push(entry);
  }

  // --- Transiciones delegadas al patrón State (RN-05) ---

  confirmar(ctx: ContextoTransicion): void {
    this.stateHandler.confirmar(this, ctx);
  }

  iniciarPreparacion(ctx: ContextoTransicion): void {
    this.stateHandler.iniciarPreparacion(this, ctx);
  }

  marcarListo(ctx: ContextoTransicion): void {
    this.stateHandler.marcarListo(this, ctx);
  }

  marcarEntregado(ctx: ContextoTransicion): void {
    this.stateHandler.marcarEntregado(this, ctx);
  }

  cancelar(ctx: ContextoTransicion): void {
    this.stateHandler.cancelar(this, ctx);
  }

  revertirEstado(ctx: ContextoTransicion): void {
    this.stateHandler.revertirExcepcional(this, ctx);
  }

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
  }): void {
    const estadoOrigen = this.estado;
    this.estado = params.nuevoEstado;
    this.stateHandler = resolverEstadoPedido(params.nuevoEstado);

    if (params.confirmadoEn !== undefined) this.confirmadoEn = params.confirmadoEn;
    if (params.enPreparacionEn !== undefined) {
      this.enPreparacionEn = params.enPreparacionEn;
    }
    if (params.listoEn !== undefined) this.listoEn = params.listoEn;
    if (params.entregadoEn !== undefined) this.entregadoEn = params.entregadoEn;
    if (params.canceladoEn !== undefined) this.canceladoEn = params.canceladoEn;
    if (params.motivoCancelacion !== undefined) {
      this.motivoCancelacion = params.motivoCancelacion;
    }
    if (params.canceladoPorId !== undefined) {
      this.canceladoPorId = params.canceladoPorId;
    }
    if (params.canceladoPorNombre !== undefined) {
      this.canceladoPorNombre = params.canceladoPorNombre;
    }

    const entry: AuditoriaEstadoEntry = {
      accion: params.accion,
      estadoOrigen,
      estadoDestino: params.nuevoEstado,
      usuarioId: params.ctx.actorId,
      usuarioNombre: params.ctx.actorNombre,
      motivo: params.ctx.motivo?.trim() || null,
      detalle: params.detalle ?? null,
      ocurridoEn: params.ctx.ahora ?? new Date(),
    };

    this.pendingAuditLogs.push(entry);
    this.auditLogs.push(entry);
  }

  // --- Edición antes de preparación (RN-10) ---

  editar(
    params: EditarPedidoParams,
    actor: { id: string; nombre: string },
    ahora: Date = new Date(),
  ): { cambioTotal: boolean; notificarCocina: boolean } {
    if (
      this.estado !== EstadoPedido.PENDIENTE &&
      this.estado !== EstadoPedido.CONFIRMADO
    ) {
      throw new DomainException(
        'CONFLICT',
        `Solo se puede editar un pedido en estado PENDIENTE o CONFIRMADO (actual: ${this.estado}).`,
        'ORDER_NOT_EDITABLE',
      );
    }

    if (!params.items.length) {
      throw new DomainException(
        'BAD_REQUEST',
        'El pedido debe conservar al menos un ítem.',
        'EMPTY_ORDER_ITEMS',
      );
    }

    const nombre =
      params.clienteNombre !== undefined
        ? params.clienteNombre.trim()
        : this.clienteNombreSnapshot;
    const celular =
      params.clienteCelular !== undefined
        ? params.clienteCelular
          ? CelularPeruano.crear(params.clienteCelular).valor
          : null
        : this.clienteCelularSnapshot;
    const direccion =
      params.direccion !== undefined
        ? params.direccion?.trim() || null
        : this.direccionSnapshot;
    const referencia =
      params.referencia !== undefined
        ? params.referencia?.trim() || null
        : this.referenciaSnapshot;
    const mesa =
      params.mesa !== undefined ? params.mesa?.trim() || null : this.mesa;

    Pedido.validarContactoPorModalidad(this.modalidad, {
      nombre,
      celular,
      direccion,
      referencia,
      mesa,
    });

    const totalAnterior = this.total;
    const nuevoTotal = Pedido.calcularTotalItems(params.items);
    const cambioTotal = nuevoTotal !== totalAnterior;

    this.clienteNombreSnapshot = nombre;
    this.clienteCelularSnapshot = celular;
    this.direccionSnapshot = direccion;
    this.referenciaSnapshot = referencia;
    this.mesa = mesa;
    this.items = [...params.items];
    this.total = nuevoTotal;

    const pagoActivo = this.obtenerPagoActivo();
    if (pagoActivo) {
      if (pagoActivo.estado === EstadoPago.PENDIENTE) {
        pagoActivo.monto = nuevoTotal;
      } else if (pagoActivo.estado === EstadoPago.CONFIRMADO && cambioTotal) {
        this.requiereAjustePago = true;
      }
    }

    const notificarCocina = this.estado === EstadoPedido.CONFIRMADO;
    if (notificarCocina) {
      this.modificadoParaCocina = true;
      this.notaModificacion =
        params.notaModificacion?.trim() ||
        'Pedido modificado por caja después de su confirmación';
    }

    const entry: AuditoriaEstadoEntry = {
      accion: 'EDITAR_PEDIDO',
      estadoOrigen: this.estado,
      estadoDestino: this.estado,
      usuarioId: actor.id,
      usuarioNombre: actor.nombre,
      motivo: params.notaModificacion?.trim() || null,
      detalle: `Total ${totalAnterior.toFixed(2)} -> ${nuevoTotal.toFixed(2)} (${params.items.length} ítems)`,
      ocurridoEn: ahora,
    };
    this.pendingAuditLogs.push(entry);
    this.auditLogs.push(entry);

    return { cambioTotal, notificarCocina };
  }

  // --- Gestión de Pagos (RN-21, RN-25, RN-26, RN-50) ---

  confirmarPago(
    actor: { id: string; nombre: string },
    referenciaYape?: string,
    ahora: Date = new Date(),
  ): Pago {
    if (this.estado === EstadoPedido.CANCELADO) {
      throw new DomainException(
        'CONFLICT',
        'No se puede confirmar pago sobre un pedido cancelado.',
        'ORDER_CANCELLED_IRREVERSIBLE',
      );
    }

    const pagoActivo = this.obtenerPagoActivo();
    if (!pagoActivo) {
      throw new DomainException(
        'CONFLICT',
        'El pedido no tiene un pago activo por confirmar.',
        'ACTIVE_PAYMENT_REQUIRED',
      );
    }

    if (
      pagoActivo.estado === EstadoPago.CONFIRMADO &&
      this.requiereAjustePago
    ) {
      pagoActivo.monto = this.total;
      if (referenciaYape?.trim() && pagoActivo.metodo === MetodoPago.YAPE) {
        pagoActivo.referenciaYape = referenciaYape.trim();
      }
      this.requiereAjustePago = false;

      const entry: AuditoriaEstadoEntry = {
        accion: 'REGULARIZAR_AJUSTE_PAGO',
        estadoOrigen: this.estado,
        estadoDestino: this.estado,
        usuarioId: actor.id,
        usuarioNombre: actor.nombre,
        motivo: null,
        detalle: `Ajuste de cobro regularizado a S/ ${this.total.toFixed(2)}`,
        ocurridoEn: ahora,
      };
      this.pendingAuditLogs.push(entry);
      this.auditLogs.push(entry);
      return pagoActivo;
    }

    pagoActivo.confirmar(actor.id, actor.nombre, referenciaYape, ahora);
    this.requiereAjustePago = false;

    const entry: AuditoriaEstadoEntry = {
      accion: 'CONFIRMAR_PAGO',
      estadoOrigen: this.estado,
      estadoDestino: this.estado,
      usuarioId: actor.id,
      usuarioNombre: actor.nombre,
      motivo: null,
      detalle: `Pago ${pagoActivo.metodo} confirmado por S/ ${pagoActivo.monto.toFixed(2)}${pagoActivo.referenciaYape ? ` (Op: ${pagoActivo.referenciaYape})` : ''}`,
      ocurridoEn: ahora,
    };
    this.pendingAuditLogs.push(entry);
    this.auditLogs.push(entry);

    return pagoActivo;
  }

  anularPagoPendiente(
    params: {
      motivo: string;
      nuevoMetodo?: MetodoPago;
      nuevoMomento?: MomentoPago;
    },
    actor: { id: string; nombre: string },
    ahora: Date = new Date(),
  ): { anulado: Pago; nuevoPago: Pago | null } {
    const pagoActivo = this.obtenerPagoActivo();
    if (!pagoActivo) {
      throw new DomainException(
        'CONFLICT',
        'No existe un pago activo para anular.',
        'ACTIVE_PAYMENT_REQUIRED',
      );
    }

    pagoActivo.anular(params.motivo);

    let nuevoPago: Pago | null = null;
    if (params.nuevoMetodo && params.nuevoMomento) {
      // RN-22 & RN-50: Solo se crea nuevo intento válido luego de anular el PENDIENTE.
      ValidadorPagoResolver.validar(
        this.modalidad,
        params.nuevoMetodo,
        params.nuevoMomento,
        this.origen,
      );
      nuevoPago = new Pago({
        metodo: params.nuevoMetodo,
        momento: params.nuevoMomento,
        estado: EstadoPago.PENDIENTE,
        monto: this.total,
        registradoPorId: actor.id,
        creadoEn: ahora,
      });
      this.payments.push(nuevoPago);
    }

    const entry: AuditoriaEstadoEntry = {
      accion: 'ANULAR_PAGO',
      estadoOrigen: this.estado,
      estadoDestino: this.estado,
      usuarioId: actor.id,
      usuarioNombre: actor.nombre,
      motivo: params.motivo.trim(),
      detalle: nuevoPago
        ? `Pago anulado y reemplazado por ${nuevoPago.metodo} (${nuevoPago.momento})`
        : 'Pago pendiente anulado',
      ocurridoEn: ahora,
    };
    this.pendingAuditLogs.push(entry);
    this.auditLogs.push(entry);

    return { anulado: pagoActivo, nuevoPago };
  }

  registrarDevolucion(
    motivo: string,
    actor: { id: string; nombre: string },
    ahora: Date = new Date(),
  ): Pago {
    if (this.estado !== EstadoPedido.CANCELADO) {
      throw new DomainException(
        'CONFLICT',
        'La devolución manual solo aplica a pedidos previamente CANCELADOS.',
        'REFUND_REQUIRES_CANCELLED_ORDER',
      );
    }

    const pagoConfirmado = this.payments.find(
      (p) => p.estado === EstadoPago.CONFIRMADO,
    );
    if (!pagoConfirmado) {
      throw new DomainException(
        'CONFLICT',
        'El pedido cancelado no cuenta con un pago CONFIRMADO para devolver.',
        'REFUND_REQUIRES_CONFIRMED_PAYMENT',
      );
    }

    pagoConfirmado.marcarDevuelto(motivo, ahora);

    const entry: AuditoriaEstadoEntry = {
      accion: 'DEVOLVER_PAGO',
      estadoOrigen: this.estado,
      estadoDestino: this.estado,
      usuarioId: actor.id,
      usuarioNombre: actor.nombre,
      motivo: motivo.trim(),
      detalle: `Devolución manual registrada por S/ ${pagoConfirmado.monto.toFixed(2)}`,
      ocurridoEn: ahora,
    };
    this.pendingAuditLogs.push(entry);
    this.auditLogs.push(entry);

    return pagoConfirmado;
  }

  static validarContactoPorModalidad(
    modalidad: ModalidadAtencion,
    datos: {
      nombre: string;
      celular: string | null;
      direccion: string | null;
      referencia: string | null;
      mesa: string | null;
    },
  ): void {
    if (modalidad === ModalidadAtencion.EN_LOCAL) {
      if (!datos.nombre.trim() && !datos.mesa?.trim()) {
        throw new DomainException(
          'BAD_REQUEST',
          'En modalidad EN_LOCAL debe indicar el nombre del cliente o el número de mesa.',
          'MISSING_LOCAL_IDENTIFIER',
        );
      }
      return;
    }

    if (!datos.nombre.trim()) {
      throw new DomainException(
        'BAD_REQUEST',
        'El nombre del cliente es obligatorio.',
        'CLIENT_NAME_REQUIRED',
      );
    }

    if (!datos.celular) {
      throw new DomainException(
        'BAD_REQUEST',
        'El celular peruano (9 dígitos) o usuario de WhatsApp (@usuario) es obligatorio para RECOJO y DELIVERY.',
        'CLIENT_PHONE_REQUIRED',
      );
    }

    if (modalidad === ModalidadAtencion.DELIVERY) {
      if (!datos.direccion?.trim() || !datos.referencia?.trim()) {
        throw new DomainException(
          'BAD_REQUEST',
          'En modalidad DELIVERY la dirección y referencia son obligatorias.',
          'DELIVERY_ADDRESS_REQUIRED',
        );
      }
    }
  }
}
