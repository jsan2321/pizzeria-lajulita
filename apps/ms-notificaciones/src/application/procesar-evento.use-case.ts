import {
  DomainEventEnvelope,
  EstadoPedido,
  EstadoPedidoActualizadoPayload,
  OrderRoutingKeys,
  OrigenPedido,
  PedidoCanceladoPayload,
  PedidoConfirmadoPayload,
  PedidoCreadoPayload,
  PedidoModificadoPayload,
  RolUsuario,
} from '@lajulita/shared-contracts';
import {
  AlertStreamPort,
  CrearAlertaData,
  ProcessedEventPort,
} from '../domain/ports/notificaciones.ports';

export class ProcesarEventoUseCase {
  constructor(
    private readonly processedRepo: ProcessedEventPort,
    private readonly alertStream: AlertStreamPort,
  ) {}

  async execute(envelope: DomainEventEnvelope<unknown>): Promise<{
    processed: boolean;
    duplicated: boolean;
  }> {
    const yaProcesado = await this.processedRepo.isProcessed(envelope.eventId);
    if (yaProcesado) {
      return { processed: false, duplicated: true };
    }

    const alertaData = this.mapEventToAlert(envelope);
    if (!alertaData) {
      await this.processedRepo.markProcessed(envelope.eventId, envelope.eventType);
      return { processed: true, duplicated: false };
    }

    const alerta = await this.processedRepo.markProcessedAndSaveAlert(alertaData);
    this.alertStream.emit(alerta);
    return { processed: true, duplicated: false };
  }

  private mapEventToAlert(
    envelope: DomainEventEnvelope<unknown>,
  ): CrearAlertaData | null {
    switch (envelope.eventType) {
      case OrderRoutingKeys.PEDIDO_CREADO: {
        const p = envelope.payload as PedidoCreadoPayload;
        if (p.origen !== OrigenPedido.WEB) return null;
        return {
          eventId: envelope.eventId,
          eventType: envelope.eventType,
          orderCodigo: p.codigo,
          targetRole: RolUsuario.CAJERO,
          titulo: `Nuevo pedido web ${p.codigo}`,
          mensaje: `${p.clienteNombre} (${p.modalidad}) — S/ ${Number(p.total).toFixed(2)}`,
        };
      }

      case OrderRoutingKeys.PEDIDO_CONFIRMADO: {
        const p = envelope.payload as PedidoConfirmadoPayload;
        return {
          eventId: envelope.eventId,
          eventType: envelope.eventType,
          orderCodigo: p.codigo,
          targetRole: RolUsuario.COCINA,
          titulo: `Pedido ${p.codigo} en cola`,
          mensaje: `${p.modalidad} — ${p.resumenItems.length} ítem(s) listos para preparar`,
        };
      }

      case OrderRoutingKeys.PEDIDO_MODIFICADO: {
        const p = envelope.payload as PedidoModificadoPayload;
        return {
          eventId: envelope.eventId,
          eventType: envelope.eventType,
          orderCodigo: p.codigo,
          targetRole: RolUsuario.COCINA,
          titulo: `¡Pedido ${p.codigo} modificado!`,
          mensaje: p.resumenCambios,
        };
      }

      case OrderRoutingKeys.ESTADO_ACTUALIZADO: {
        const p = envelope.payload as EstadoPedidoActualizadoPayload;
        if (p.nuevoEstado !== EstadoPedido.LISTO) return null;
        return {
          eventId: envelope.eventId,
          eventType: envelope.eventType,
          orderCodigo: p.codigo,
          targetRole: RolUsuario.CAJERO,
          titulo: `¡Pedido ${p.codigo} LISTO!`,
          mensaje: `${p.clienteNombre} — listo en barra para entrega/despacho`,
        };
      }

      case OrderRoutingKeys.PEDIDO_CANCELADO: {
        const p = envelope.payload as PedidoCanceladoPayload;
        if (
          ![
            EstadoPedido.CONFIRMADO,
            EstadoPedido.EN_PREPARACION,
            EstadoPedido.LISTO,
          ].includes(p.estadoPrevio)
        ) {
          return null;
        }
        return {
          eventId: envelope.eventId,
          eventType: envelope.eventType,
          orderCodigo: p.codigo,
          targetRole: RolUsuario.COCINA,
          titulo: `¡Pedido ${p.codigo} CANCELADO!`,
          mensaje: `Motivo: ${p.motivo}`,
        };
      }

      default:
        return null;
    }
  }
}
