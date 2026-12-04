import { RolUsuario } from '@lajulita/shared-contracts';
import { DatosPedidoWhatsApp } from '../strategy/whatsapp-template.strategy';

export const PROCESSED_EVENT_PORT = Symbol('PROCESSED_EVENT_PORT');
export const ALERT_STREAM_PORT = Symbol('ALERT_STREAM_PORT');
export const ORDER_LOOKUP_PORT = Symbol('ORDER_LOOKUP_PORT');

export interface AlertaInterna {
  id: string;
  eventId: string;
  orderCodigo: string;
  targetRole: RolUsuario;
  titulo: string;
  mensaje: string;
  leida: boolean;
  createdAt: Date;
}

export interface CrearAlertaData {
  eventId: string;
  eventType: string;
  orderCodigo: string;
  targetRole: RolUsuario;
  titulo: string;
  mensaje: string;
}

export interface ProcessedEventPort {
  isProcessed(eventId: string): Promise<boolean>;
  markProcessed(eventId: string, eventType: string): Promise<void>;
  markProcessedAndSaveAlert(data: CrearAlertaData): Promise<AlertaInterna>;
  listRecentAlerts(role?: RolUsuario, limit?: number): Promise<AlertaInterna[]>;
}

export interface AlertStreamPort {
  emit(alerta: AlertaInterna): void;
}

export interface OrderLookupPort {
  getOrderForWhatsApp(
    orderId: string,
    authHeader?: string,
  ): Promise<DatosPedidoWhatsApp | null>;
}
