import { randomUUID } from 'crypto';
import { EstadoPedido } from '@lajulita/shared-contracts';
import { Pedido } from '../../domain/entities/pedido.entity';
import { DomainException } from '../../domain/exceptions/domain.exception';
import {
  construirItemsDesdeCatalogo,
  ItemSolicitudInput,
  PedidoCajaFactory,
  PedidoWebFactory,
} from '../../domain/factory/pedido.factory';
import { CatalogoQueryPort } from '../../domain/ports/catalogo-query.port';
import { PedidoEventPublisherPort } from '../../domain/ports/pedido-event-publisher.port';
import { PedidoRepositoryPort } from '../../domain/ports/pedido-repository.port';
import { CelularPeruano } from '../../domain/value-objects/pedido.vos';
import {
  ActorUsuario,
  CrearPedidoCajaCommand,
  CrearPedidoWebCommand,
  EditarPedidoCommand,
  mapPedidoOperativoView,
  PedidoOperativoView,
} from '../dto/pedido-app.dto';

export class PedidoCommandsUseCases {
  constructor(
    private readonly pedidoRepo: PedidoRepositoryPort,
    private readonly catalogoPort: CatalogoQueryPort,
    private readonly eventPublisher: PedidoEventPublisherPort,
  ) {}

  async crearPedidoWeb(cmd: CrearPedidoWebCommand): Promise<PedidoOperativoView> {
    if (!cmd.items.length) {
      throw new DomainException(
        'BAD_REQUEST',
        'Todo pedido debe incluir al menos un producto.',
        'EMPTY_ORDER_ITEMS',
      );
    }

    const celular = CelularPeruano.crear(cmd.clienteCelular).valor;
    const catalogoValidado = await this.validarItemsContraCatalogo(cmd.items);

    const [codigo, perfil] = await Promise.all([
      this.pedidoRepo.nextOrderCode(),
      this.pedidoRepo.upsertCustomerProfile({
        celular,
        nombre: cmd.clienteNombre.trim(),
        ultimaDireccion: cmd.direccion?.trim() || null,
        ultimaReferencia: cmd.referencia?.trim() || null,
      }),
    ]);

    const pedido = PedidoWebFactory.crear({
      id: randomUUID(),
      codigo,
      customerProfileId: perfil.id,
      modalidad: cmd.modalidad,
      clienteNombre: cmd.clienteNombre,
      clienteCelular: celular,
      direccion: cmd.direccion,
      referencia: cmd.referencia,
      metodoPago: cmd.metodoPago,
      momentoPago: cmd.momentoPago,
      itemsInput: cmd.items,
      catalogoValidado,
    });

    const guardado = await this.pedidoRepo.saveNewOrder(pedido);
    await this.emitirPedidoCreado(guardado);

    return mapPedidoOperativoView(guardado);
  }

  async crearPedidoCaja(
    cmd: CrearPedidoCajaCommand,
    actor: ActorUsuario,
  ): Promise<PedidoOperativoView> {
    if (!cmd.items.length) {
      throw new DomainException(
        'BAD_REQUEST',
        'Todo pedido debe incluir al menos un producto.',
        'EMPTY_ORDER_ITEMS',
      );
    }

    const celularLimpio = cmd.clienteCelular?.trim()
      ? CelularPeruano.crear(cmd.clienteCelular).valor
      : null;

    const catalogoValidado = await this.validarItemsContraCatalogo(cmd.items);
    const codigo = await this.pedidoRepo.nextOrderCode();

    let customerProfileId: string | null = null;
    if (celularLimpio) {
      const perfil = await this.pedidoRepo.upsertCustomerProfile({
        celular: celularLimpio,
        nombre: cmd.clienteNombre?.trim() || (cmd.mesa ? `Mesa ${cmd.mesa}` : 'Cliente'),
        ultimaDireccion: cmd.direccion?.trim() || null,
        ultimaReferencia: cmd.referencia?.trim() || null,
      });
      customerProfileId = perfil.id;
    }

    const pedido = PedidoCajaFactory.crear({
      id: randomUUID(),
      codigo,
      customerProfileId,
      origen: cmd.origen,
      modalidad: cmd.modalidad,
      clienteNombre: cmd.clienteNombre,
      clienteCelular: celularLimpio ?? undefined,
      direccion: cmd.direccion,
      referencia: cmd.referencia,
      mesa: cmd.mesa,
      metodoPago: cmd.metodoPago,
      momentoPago: cmd.momentoPago,
      pagoConfirmadoInmediato: cmd.pagoConfirmadoInmediato,
      referenciaYape: cmd.referenciaYape,
      confirmarInmediato: cmd.confirmarInmediato,
      actor,
      itemsInput: cmd.items,
      catalogoValidado,
    });

    const guardado = await this.pedidoRepo.saveNewOrder(pedido);
    await this.emitirPedidoCreado(guardado);
    if (guardado.estado === EstadoPedido.CONFIRMADO) {
      await this.emitirPedidoConfirmado(guardado);
    }

    return mapPedidoOperativoView(guardado);
  }

  async editarPedido(
    orderId: string,
    cmd: EditarPedidoCommand,
    actor: ActorUsuario,
  ): Promise<PedidoOperativoView> {
    const pedido = await this.obtenerPedidoOError(orderId);
    if (
      pedido.estado !== EstadoPedido.PENDIENTE &&
      pedido.estado !== EstadoPedido.CONFIRMADO
    ) {
      throw new DomainException(
        'CONFLICT',
        `Solo se puede editar un pedido en estado PENDIENTE o CONFIRMADO (actual: ${pedido.estado}).`,
        'ORDER_NOT_EDITABLE',
      );
    }

    if (!cmd.items.length) {
      throw new DomainException(
        'BAD_REQUEST',
        'El pedido debe conservar al menos un ítem.',
        'EMPTY_ORDER_ITEMS',
      );
    }

    const catalogoValidado = await this.validarItemsContraCatalogo(cmd.items);
    const nuevosItems = construirItemsDesdeCatalogo(cmd.items, catalogoValidado);

    const { notificarCocina } = pedido.editar(
      {
        items: nuevosItems,
        clienteNombre: cmd.clienteNombre,
        clienteCelular: cmd.clienteCelular,
        direccion: cmd.direccion,
        referencia: cmd.referencia,
        mesa: cmd.mesa,
        notaModificacion: cmd.notaModificacion,
      },
      { id: actor.id, nombre: actor.nombre },
    );

    const actualizado = await this.pedidoRepo.saveOrderUpdate(pedido, true);

    if (notificarCocina) {
      await this.emitirSeguro(() =>
        this.eventPublisher.publishOrderModified({
          pedidoId: actualizado.id,
          codigo: actualizado.codigo,
          modificadoEn: new Date().toISOString(),
          resumenCambios:
            actualizado.notaModificacion ?? 'Ítems o datos actualizados por caja',
        }),
      );
    }

    return mapPedidoOperativoView(actualizado);
  }

  async confirmarPedido(
    orderId: string,
    actor: ActorUsuario,
  ): Promise<PedidoOperativoView> {
    const pedido = await this.obtenerPedidoOError(orderId);
    pedido.confirmar({
      actorId: actor.id,
      actorNombre: actor.nombre,
      actorRol: actor.rol,
    });

    const actualizado = await this.pedidoRepo.saveOrderUpdate(pedido, false);
    await this.emitirPedidoConfirmado(actualizado);
    return mapPedidoOperativoView(actualizado);
  }

  async iniciarPreparacion(
    orderId: string,
    actor: ActorUsuario,
  ): Promise<PedidoOperativoView> {
    const pedido = await this.obtenerPedidoOError(orderId);
    const estadoAnterior = pedido.estado;
    pedido.iniciarPreparacion({
      actorId: actor.id,
      actorNombre: actor.nombre,
      actorRol: actor.rol,
    });

    const actualizado = await this.pedidoRepo.saveOrderUpdate(pedido, false);
    await this.emitirEstadoActualizado(actualizado, estadoAnterior);
    return mapPedidoOperativoView(actualizado);
  }

  async marcarListo(
    orderId: string,
    actor: ActorUsuario,
  ): Promise<PedidoOperativoView> {
    const pedido = await this.obtenerPedidoOError(orderId);
    const estadoAnterior = pedido.estado;
    pedido.marcarListo({
      actorId: actor.id,
      actorNombre: actor.nombre,
      actorRol: actor.rol,
    });

    const actualizado = await this.pedidoRepo.saveOrderUpdate(pedido, false);
    await this.emitirEstadoActualizado(actualizado, estadoAnterior);
    return mapPedidoOperativoView(actualizado);
  }

  async entregarPedido(
    orderId: string,
    actor: ActorUsuario,
  ): Promise<PedidoOperativoView> {
    const pedido = await this.obtenerPedidoOError(orderId);
    const estadoAnterior = pedido.estado;
    pedido.marcarEntregado({
      actorId: actor.id,
      actorNombre: actor.nombre,
      actorRol: actor.rol,
    });

    const actualizado = await this.pedidoRepo.saveOrderUpdate(pedido, false);
    await this.emitirEstadoActualizado(actualizado, estadoAnterior);
    return mapPedidoOperativoView(actualizado);
  }

  async cancelarPedido(
    orderId: string,
    motivo: string,
    actor: ActorUsuario,
  ): Promise<PedidoOperativoView> {
    const pedido = await this.obtenerPedidoOError(orderId);
    const estadoPrevio = pedido.estado;
    pedido.cancelar({
      actorId: actor.id,
      actorNombre: actor.nombre,
      actorRol: actor.rol,
      motivo,
    });

    const actualizado = await this.pedidoRepo.saveOrderUpdate(pedido, false);
    await this.emitirSeguro(() =>
      this.eventPublisher.publishOrderCancelled({
        pedidoId: actualizado.id,
        codigo: actualizado.codigo,
        estadoPrevio,
        motivo: actualizado.motivoCancelacion ?? motivo,
        clienteNombre: actualizado.clienteNombreSnapshot,
        celular: actualizado.clienteCelularSnapshot,
        canceladoEn: (actualizado.canceladoEn ?? new Date()).toISOString(),
      }),
    );

    return mapPedidoOperativoView(actualizado);
  }

  async revertirEstadoPedido(
    orderId: string,
    motivo: string,
    actor: ActorUsuario,
  ): Promise<PedidoOperativoView> {
    const pedido = await this.obtenerPedidoOError(orderId);
    const estadoAnterior = pedido.estado;
    pedido.revertirEstado({
      actorId: actor.id,
      actorNombre: actor.nombre,
      actorRol: actor.rol,
      motivo,
    });

    const actualizado = await this.pedidoRepo.saveOrderUpdate(pedido, false);
    await this.emitirEstadoActualizado(actualizado, estadoAnterior);
    return mapPedidoOperativoView(actualizado);
  }

  private async obtenerPedidoOError(orderId: string): Promise<Pedido> {
    const pedido = await this.pedidoRepo.findById(orderId);
    if (!pedido) {
      throw new DomainException(
        'NOT_FOUND',
        `Pedido no encontrado: ${orderId}`,
        'ORDER_NOT_FOUND',
      );
    }
    return pedido;
  }

  private async validarItemsContraCatalogo(items: ItemSolicitudInput[]) {
    return this.catalogoPort.validateItems(
      items.map((item) => ({
        productId: item.productId,
        presentationId: item.presentationId,
        cantidad: item.cantidad,
        addonIds: item.addonIds,
      })),
    );
  }

  private async emitirPedidoCreado(pedido: Pedido): Promise<void> {
    await this.emitirSeguro(() =>
      this.eventPublisher.publishOrderCreated({
        pedidoId: pedido.id,
        codigo: pedido.codigo,
        origen: pedido.origen,
        modalidad: pedido.modalidad,
        clienteNombre: pedido.clienteNombreSnapshot,
        celular: pedido.clienteCelularSnapshot,
        total: pedido.total,
        creadoEn: pedido.creadoEn.toISOString(),
      }),
    );
  }

  private async emitirPedidoConfirmado(pedido: Pedido): Promise<void> {
    await this.emitirSeguro(() =>
      this.eventPublisher.publishOrderConfirmed({
        pedidoId: pedido.id,
        codigo: pedido.codigo,
        modalidad: pedido.modalidad,
        confirmadoEn: (pedido.confirmadoEn ?? new Date()).toISOString(),
        resumenItems: pedido.items.map((i) => ({
          nombre: i.nombreSnapshot,
          presentacion: i.presentacionSnapshot,
          cantidad: i.cantidad,
        })),
      }),
    );
  }

  private async emitirEstadoActualizado(
    pedido: Pedido,
    estadoAnterior: EstadoPedido,
  ): Promise<void> {
    await this.emitirSeguro(() =>
      this.eventPublisher.publishOrderStateUpdated({
        pedidoId: pedido.id,
        codigo: pedido.codigo,
        estadoAnterior,
        nuevoEstado: pedido.estado,
        clienteNombre: pedido.clienteNombreSnapshot,
        celular: pedido.clienteCelularSnapshot,
        actualizadoEn: new Date().toISOString(),
      }),
    );
  }

  /**
   * RN-43: Los fallos del broker nunca bloquean las operaciones transaccionales.
   */
  private async emitirSeguro(fn: () => Promise<void>): Promise<void> {
    try {
      await fn();
    } catch (err) {
      console.warn('[ms-pedidos] Error no bloqueante publicando evento RabbitMQ:', err);
    }
  }
}
