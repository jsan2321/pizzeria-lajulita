import {
  EstadoPedido,
  ModalidadAtencion,
  OrderRoutingKeys,
  OrigenPedido,
  RolUsuario,
} from '@lajulita/shared-contracts';
import { ProcesarEventoUseCase } from '../src/application/procesar-evento.use-case';
import {
  AlertaInterna,
  AlertStreamPort,
  CrearAlertaData,
  ProcessedEventPort,
} from '../src/domain/ports/notificaciones.ports';
import { PlantillaWhatsAppResolver } from '../src/domain/strategy/whatsapp-template.strategy';

class InMemoryProcessedRepo implements ProcessedEventPort {
  public processed = new Set<string>();
  public alerts: AlertaInterna[] = [];

  async isProcessed(eventId: string) {
    return this.processed.has(eventId);
  }
  async markProcessed(eventId: string) {
    this.processed.add(eventId);
  }
  async markProcessedAndSaveAlert(data: CrearAlertaData): Promise<AlertaInterna> {
    this.processed.add(data.eventId);
    const alerta: AlertaInterna = {
      id: `alerta-${this.alerts.length + 1}`,
      eventId: data.eventId,
      orderCodigo: data.orderCodigo,
      targetRole: data.targetRole,
      titulo: data.titulo,
      mensaje: data.mensaje,
      leida: false,
      createdAt: new Date(),
    };
    this.alerts.push(alerta);
    return alerta;
  }
  async listRecentAlerts() {
    return this.alerts;
  }
}

class FakeAlertStream implements AlertStreamPort {
  public emitted: AlertaInterna[] = [];
  emit(alerta: AlertaInterna) {
    this.emitted.push(alerta);
  }
}

describe('ms-notificaciones (Fase 4)', () => {
  it('procesa eventos de forma idempotente sin duplicar alertas SSE', async () => {
    const repo = new InMemoryProcessedRepo();
    const stream = new FakeAlertStream();
    const useCase = new ProcesarEventoUseCase(repo, stream);

    const envelope = {
      eventId: 'evt-111',
      eventType: OrderRoutingKeys.PEDIDO_CREADO,
      occurredAt: new Date().toISOString(),
      version: 1 as const,
      payload: {
        pedidoId: 'ped-1',
        codigo: 'JUL-1001',
        origen: OrigenPedido.WEB,
        modalidad: ModalidadAtencion.DELIVERY,
        clienteNombre: 'Ana Torres',
        celular: '987654321',
        total: 44,
        creadoEn: new Date().toISOString(),
      },
    };

    const first = await useCase.execute(envelope);
    const second = await useCase.execute(envelope);

    expect(first).toEqual({ processed: true, duplicated: false });
    expect(second).toEqual({ processed: false, duplicated: true });
    expect(stream.emitted).toHaveLength(1);
    expect(stream.emitted[0].targetRole).toBe(RolUsuario.CAJERO);
  });

  it('construye enlace wa.me con prefijo 51 para celular y sin prefijo para @usuario', () => {
    const resPhone = PlantillaWhatsAppResolver.construirUrl({
      codigo: 'JUL-1001',
      estado: EstadoPedido.LISTO,
      modalidad: ModalidadAtencion.RECOJO,
      clienteNombre: 'Carlos',
      celular: '950167906',
      total: 44,
    });

    expect(resPhone.url.startsWith('https://wa.me/51950167906?text=')).toBe(true);
    expect(resPhone.mensaje).toContain('JUL-1001');
    expect(resPhone.mensaje).toContain('LISTO');

    const resUser = PlantillaWhatsAppResolver.construirUrl({
      codigo: 'JUL-1002',
      estado: EstadoPedido.CONFIRMADO,
      modalidad: ModalidadAtencion.DELIVERY,
      clienteNombre: 'Ana',
      celular: '@ana_pizza',
      total: 34,
    });

    expect(resUser.url.startsWith('https://wa.me/ana_pizza?text=')).toBe(true);
  });
});
