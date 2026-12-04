import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import * as amqplib from 'amqplib';
import {
  DomainEventEnvelope,
  ORDER_EVENTS_EXCHANGE,
} from '@lajulita/shared-contracts';
import { ProcesarEventoUseCase } from '../../application/procesar-evento.use-case';

const NOTIFICATIONS_QUEUE = 'julita.notifications.orders';

@Injectable()
export class RabbitMQConsumerService implements OnModuleInit, OnModuleDestroy {
  private readonly url =
    process.env.RABBITMQ_URL || 'amqp://lajulita:lajulita_rmq_2026@localhost:5672';
  private connection: amqplib.ChannelModel | null = null;
  private channel: amqplib.Channel | null = null;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private stopped = false;

  constructor(private readonly procesarEvento: ProcesarEventoUseCase) {}

  async onModuleInit(): Promise<void> {
    void this.connectAndConsume();
  }

  private async connectAndConsume(): Promise<void> {
    if (this.stopped) return;
    try {
      const conn = await amqplib.connect(this.url, { timeout: 3000 });
      conn.on('error', () => this.scheduleReconnect());
      conn.on('close', () => this.scheduleReconnect());

      const ch = await conn.createChannel();
      await ch.assertExchange(ORDER_EVENTS_EXCHANGE, 'topic', { durable: true });
      await ch.assertQueue(NOTIFICATIONS_QUEUE, { durable: true });
      await ch.bindQueue(NOTIFICATIONS_QUEUE, ORDER_EVENTS_EXCHANGE, 'order.*');
      await ch.prefetch(10);

      await ch.consume(NOTIFICATIONS_QUEUE, async (msg) => {
        if (!msg) return;
        try {
          const envelope = JSON.parse(
            msg.content.toString(),
          ) as DomainEventEnvelope<unknown>;
          await this.procesarEvento.execute(envelope);
          ch.ack(msg);
        } catch (err) {
          console.error('[ms-notificaciones] Error procesando evento:', err);
          ch.nack(msg, false, false);
        }
      });

      this.connection = conn;
      this.channel = ch;
      console.log('[ms-notificaciones] Conectado a RabbitMQ consumiendo order.*');
    } catch (err) {
      console.warn('[ms-notificaciones] RabbitMQ no disponible, reintentando en 5s...');
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect(): void {
    this.channel = null;
    this.connection = null;
    if (this.stopped || this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      void this.connectAndConsume();
    }, 5000);
  }

  async onModuleDestroy(): Promise<void> {
    this.stopped = true;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    try {
      await this.channel?.close();
      await this.connection?.close();
    } catch {
      // ignore
    }
  }
}
