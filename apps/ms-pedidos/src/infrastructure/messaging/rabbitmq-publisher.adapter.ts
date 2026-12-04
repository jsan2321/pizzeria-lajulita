import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { randomUUID } from 'crypto';
import * as amqplib from 'amqplib';
import {
  DomainEventEnvelope,
  EstadoPedidoActualizadoPayload,
  ORDER_EVENTS_EXCHANGE,
  OrderRoutingKey,
  OrderRoutingKeys,
  PedidoCanceladoPayload,
  PedidoConfirmadoPayload,
  PedidoCreadoPayload,
  PedidoModificadoPayload,
} from '@lajulita/shared-contracts';
import { PedidoEventPublisherPort } from '../../domain/ports/pedido-event-publisher.port';

/**
 * Adaptador RabbitMQ en modo fire-and-forget sobre exchange topic durable (RN-43).
 */
@Injectable()
export class RabbitMQPublisherAdapter
  implements PedidoEventPublisherPort, OnModuleDestroy
{
  private readonly url =
    process.env.RABBITMQ_URL || 'amqp://lajulita:lajulita_rmq_2026@localhost:5672';
  private connection: amqplib.ChannelModel | null = null;
  private channel: amqplib.ConfirmChannel | null = null;

  async publishOrderCreated(payload: PedidoCreadoPayload): Promise<void> {
    await this.publish(OrderRoutingKeys.PEDIDO_CREADO, payload);
  }

  async publishOrderConfirmed(payload: PedidoConfirmadoPayload): Promise<void> {
    await this.publish(OrderRoutingKeys.PEDIDO_CONFIRMADO, payload);
  }

  async publishOrderModified(payload: PedidoModificadoPayload): Promise<void> {
    await this.publish(OrderRoutingKeys.PEDIDO_MODIFICADO, payload);
  }

  async publishOrderStateUpdated(
    payload: EstadoPedidoActualizadoPayload,
  ): Promise<void> {
    await this.publish(OrderRoutingKeys.ESTADO_ACTUALIZADO, payload);
  }

  async publishOrderCancelled(payload: PedidoCanceladoPayload): Promise<void> {
    await this.publish(OrderRoutingKeys.PEDIDO_CANCELADO, payload);
  }

  private async publish<TPayload>(
    routingKey: OrderRoutingKey,
    payload: TPayload,
  ): Promise<void> {
    const ch = await this.ensureChannel();
    if (!ch) return;

    const envelope: DomainEventEnvelope<TPayload> = {
      eventId: randomUUID(),
      eventType: routingKey,
      occurredAt: new Date().toISOString(),
      version: 1,
      payload,
    };

    try {
      ch.publish(
        ORDER_EVENTS_EXCHANGE,
        routingKey,
        Buffer.from(JSON.stringify(envelope)),
        {
          persistent: true,
          contentType: 'application/json',
          messageId: envelope.eventId,
        },
      );
    } catch (err) {
      console.warn(`[ms-pedidos] Fallo al publicar ${routingKey}:`, err);
      this.resetConnection();
    }
  }

  private async ensureChannel(): Promise<amqplib.ConfirmChannel | null> {
    if (this.channel) return this.channel;

    try {
      const conn = await amqplib.connect(this.url, { timeout: 2000 });
      conn.on('error', () => this.resetConnection());
      conn.on('close', () => this.resetConnection());

      const ch = await conn.createConfirmChannel();
      await ch.assertExchange(ORDER_EVENTS_EXCHANGE, 'topic', { durable: true });

      this.connection = conn;
      this.channel = ch;
      return ch;
    } catch (err) {
      console.warn('[ms-pedidos] RabbitMQ no disponible temporalmente (RN-43):', err);
      this.resetConnection();
      return null;
    }
  }

  private resetConnection(): void {
    this.channel = null;
    this.connection = null;
  }

  async onModuleDestroy(): Promise<void> {
    try {
      await this.channel?.close();
      await this.connection?.close();
    } catch {
      // ignore close errors during shutdown
    } finally {
      this.resetConnection();
    }
  }
}
