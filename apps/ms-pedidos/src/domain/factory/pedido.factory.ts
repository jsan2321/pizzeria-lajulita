import {
  EstadoPago,
  EstadoPedido,
  MetodoPago,
  ModalidadAtencion,
  MomentoPago,
  OrigenPedido,
  RolUsuario,
} from '@lajulita/shared-contracts';
import { ItemPedido } from '../entities/item-pedido.vo';
import { Pago } from '../entities/pago.entity';
import { Pedido } from '../entities/pedido.entity';
import { DomainException } from '../exceptions/domain.exception';
import { ValidatedCatalogResult } from '../ports/catalogo-query.port';
import { ValidadorPagoResolver } from '../strategy/validador-pago.strategy';
import { CelularPeruano } from '../value-objects/pedido.vos';

export interface ItemSolicitudInput {
  productId?: string;
  presentationId: string;
  cantidad: number;
  addonIds?: string[];
  ingredientesRemovidos?: string[];
  observaciones?: string;
}

export interface CrearPedidoWebInput {
  id: string;
  codigo: string;
  customerProfileId: string | null;
  modalidad: ModalidadAtencion;
  clienteNombre: string;
  clienteCelular: string;
  direccion?: string;
  referencia?: string;
  metodoPago: MetodoPago;
  momentoPago: MomentoPago;
  itemsInput: ItemSolicitudInput[];
  catalogoValidado: ValidatedCatalogResult;
  ahora?: Date;
}

export interface CrearPedidoCajaInput {
  id: string;
  codigo: string;
  customerProfileId: string | null;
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
  actor: { id: string; nombre: string; rol: RolUsuario };
  itemsInput: ItemSolicitudInput[];
  catalogoValidado: ValidatedCatalogResult;
  ahora?: Date;
}

export function construirItemsDesdeCatalogo(
  itemsInput: ItemSolicitudInput[],
  catalogoValidado: ValidatedCatalogResult,
): ItemPedido[] {
  if (!itemsInput.length || itemsInput.length !== catalogoValidado.items.length) {
    throw new DomainException(
      'BAD_REQUEST',
      'La lista de ítems validados no coincide con los ítems solicitados.',
      'ITEMS_VALIDATION_MISMATCH',
    );
  }

  return itemsInput.map((input, idx) => {
    const validado = catalogoValidado.items[idx];
    return ItemPedido.crearDesdeCatalogo({
      productId: validado.productId,
      presentationId: validado.presentationId,
      categoryId: validado.categoryId ?? null,
      nombreSnapshot: validado.productNombre,
      presentacionSnapshot: validado.presentationNombre,
      precioBaseSnapshot: validado.precioUnitario,
      ingredientesRemovidos: input.ingredientesRemovidos ?? [],
      adicionalesSnapshot: validado.addons,
      observaciones: input.observaciones ?? null,
      cantidad: validado.cantidad,
    });
  });
}

/**
 * Factory Method para pedidos ingresados desde la web pública (RN-03, RN-06, RN-15, RN-46).
 */
export class PedidoWebFactory {
  static crear(input: CrearPedidoWebInput): Pedido {
    // RN-46: Horario comercial activo obligatorio en canal web.
    if (!input.catalogoValidado.abiertoAhora) {
      throw new DomainException(
        'CONFLICT',
        'El local se encuentra cerrado en este momento. Puedes explorar la carta y volver en nuestro horario de atención.',
        'BUSINESS_CLOSED',
      );
    }

    // RN-03: Visitante web solo puede elegir RECOJO o DELIVERY.
    if (input.modalidad === ModalidadAtencion.EN_LOCAL) {
      throw new DomainException(
        'BAD_REQUEST',
        'La modalidad EN_LOCAL es exclusiva para atención en caja.',
        'WEB_EN_LOCAL_FORBIDDEN',
      );
    }

    const celular = CelularPeruano.crear(input.clienteCelular).valor;
    const nombre = input.clienteNombre.trim();
    const direccion = input.direccion?.trim() || null;
    const referencia = input.referencia?.trim() || null;

    Pedido.validarContactoPorModalidad(input.modalidad, {
      nombre,
      celular,
      direccion,
      referencia,
      mesa: null,
    });

    // RN-22: Estrategia estricta de pagos por modalidad y origen.
    ValidadorPagoResolver.validar(
      input.modalidad,
      input.metodoPago,
      input.momentoPago,
      OrigenPedido.WEB,
    );

    const items = construirItemsDesdeCatalogo(
      input.itemsInput,
      input.catalogoValidado,
    );
    const total = Pedido.calcularTotalItems(items);
    const ahora = input.ahora ?? new Date();

    const pagoInicial = new Pago({
      metodo: input.metodoPago,
      momento: input.momentoPago,
      estado: EstadoPago.PENDIENTE,
      monto: total,
      creadoEn: ahora,
    });

    const pedido = new Pedido({
      id: input.id,
      codigo: input.codigo,
      customerProfileId: input.customerProfileId,
      origen: OrigenPedido.WEB,
      modalidad: input.modalidad,
      estado: EstadoPedido.PENDIENTE,
      clienteNombreSnapshot: nombre,
      clienteCelularSnapshot: celular,
      direccionSnapshot: direccion,
      referenciaSnapshot: referencia,
      mesa: null,
      total,
      modificadoParaCocina: false,
      notaModificacion: null,
      requiereAjustePago: false,
      motivoCancelacion: null,
      canceladoPorId: null,
      canceladoPorNombre: null,
      creadoEn: ahora,
      confirmadoEn: null,
      enPreparacionEn: null,
      listoEn: null,
      entregadoEn: null,
      canceladoEn: null,
      items,
      payments: [pagoInicial],
    });

    pedido.registrarAuditoriaInicial({
      accion: 'CREAR_PEDIDO_WEB',
      estadoOrigen: null,
      estadoDestino: EstadoPedido.PENDIENTE,
      usuarioId: null,
      usuarioNombre: 'Cliente Web',
      motivo: null,
      detalle: `Pedido web ${input.modalidad} registrado por S/ ${total.toFixed(2)}`,
      ocurridoEn: ahora,
    });

    return pedido;
  }
}

/**
 * Factory Method para pedidos transcritos o atendidos en Caja (WHATSAPP, TELEFONO, LOCAL).
 */
export class PedidoCajaFactory {
  static crear(input: CrearPedidoCajaInput): Pedido {
    if (input.origen === OrigenPedido.WEB) {
      throw new DomainException(
        'BAD_REQUEST',
        'El canal de caja solo admite orígenes WHATSAPP, TELEFONO o LOCAL.',
        'INVALID_CASHIER_ORIGIN',
      );
    }

    // Regla de oro del lenguaje ubicuo: EN_LOCAL solo admite origen LOCAL.
    if (
      input.modalidad === ModalidadAtencion.EN_LOCAL &&
      input.origen !== OrigenPedido.LOCAL
    ) {
      throw new DomainException(
        'BAD_REQUEST',
        'La modalidad EN_LOCAL solo puede registrarse con origen LOCAL.',
        'LOCAL_ORIGIN_REQUIRED',
      );
    }

    const celular = input.clienteCelular?.trim()
      ? CelularPeruano.crear(input.clienteCelular).valor
      : null;
    const mesa = input.mesa?.trim() || null;
    const nombre =
      input.clienteNombre?.trim() || (mesa ? `Mesa ${mesa}` : '');
    const direccion = input.direccion?.trim() || null;
    const referencia = input.referencia?.trim() || null;

    Pedido.validarContactoPorModalidad(input.modalidad, {
      nombre,
      celular,
      direccion,
      referencia,
      mesa,
    });

    ValidadorPagoResolver.validar(
      input.modalidad,
      input.metodoPago,
      input.momentoPago,
      input.origen,
    );

    const items = construirItemsDesdeCatalogo(
      input.itemsInput,
      input.catalogoValidado,
    );
    const total = Pedido.calcularTotalItems(items);
    const ahora = input.ahora ?? new Date();

    const pagoInicial = new Pago({
      metodo: input.metodoPago,
      momento: input.momentoPago,
      estado: EstadoPago.PENDIENTE,
      monto: total,
      registradoPorId: input.actor.id,
      creadoEn: ahora,
    });

    if (input.pagoConfirmadoInmediato) {
      pagoInicial.confirmar(
        input.actor.id,
        input.actor.nombre,
        input.referenciaYape,
        ahora,
      );
    }

    const pedido = new Pedido({
      id: input.id,
      codigo: input.codigo,
      customerProfileId: input.customerProfileId,
      origen: input.origen,
      modalidad: input.modalidad,
      estado: EstadoPedido.PENDIENTE,
      clienteNombreSnapshot: nombre,
      clienteCelularSnapshot: celular,
      direccionSnapshot: direccion,
      referenciaSnapshot: referencia,
      mesa,
      total,
      modificadoParaCocina: false,
      notaModificacion: null,
      requiereAjustePago: false,
      motivoCancelacion: null,
      canceladoPorId: null,
      canceladoPorNombre: null,
      creadoEn: ahora,
      confirmadoEn: null,
      enPreparacionEn: null,
      listoEn: null,
      entregadoEn: null,
      canceladoEn: null,
      items,
      payments: [pagoInicial],
    });

    pedido.registrarAuditoriaInicial({
      accion: 'CREAR_PEDIDO_CAJA',
      estadoOrigen: null,
      estadoDestino: EstadoPedido.PENDIENTE,
      usuarioId: input.actor.id,
      usuarioNombre: input.actor.nombre,
      motivo: null,
      detalle: `Pedido caja (${input.origen} / ${input.modalidad}) por S/ ${total.toFixed(2)}`,
      ocurridoEn: ahora,
    });

    if (input.confirmarInmediato) {
      pedido.confirmar({
        actorId: input.actor.id,
        actorNombre: input.actor.nombre,
        actorRol: input.actor.rol,
        ahora,
      });
    }

    return pedido;
  }
}
