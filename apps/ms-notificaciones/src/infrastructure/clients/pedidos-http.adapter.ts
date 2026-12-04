import { Injectable } from '@nestjs/common';
import { EstadoPedido, ModalidadAtencion } from '@lajulita/shared-contracts';
import { DomainException } from '../../domain/exceptions/domain.exception';
import { OrderLookupPort } from '../../domain/ports/notificaciones.ports';
import { DatosPedidoWhatsApp } from '../../domain/strategy/whatsapp-template.strategy';

@Injectable()
export class PedidosHttpAdapter implements OrderLookupPort {
  private readonly baseUrl = (
    process.env.MS_PEDIDOS_URL || 'http://localhost:3003'
  ).replace(/\/+$/, '');

  async getOrderForWhatsApp(
    orderId: string,
    authHeader?: string,
  ): Promise<DatosPedidoWhatsApp | null> {
    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}/api/orders/${orderId}`, {
        headers: authHeader ? { Authorization: authHeader } : undefined,
        signal: AbortSignal.timeout(3000),
      });
    } catch {
      throw new DomainException(
        'SERVICE_UNAVAILABLE',
        'No se pudo consultar el pedido en ms-pedidos.',
        'ORDERS_SERVICE_UNAVAILABLE',
      );
    }

    if (res.status === 404) return null;
    if (res.status === 401) {
      throw new DomainException('UNAUTHORIZED', 'No autorizado.', 'UNAUTHORIZED');
    }
    if (res.status === 403) {
      throw new DomainException('FORBIDDEN', 'Acceso denegado.', 'FORBIDDEN');
    }
    if (!res.ok) {
      throw new DomainException(
        'SERVICE_UNAVAILABLE',
        `Error consultando ms-pedidos (HTTP ${res.status}).`,
        'ORDERS_SERVICE_UNAVAILABLE',
      );
    }

    const data = (await res.json()) as {
      codigo: string;
      estado: EstadoPedido;
      modalidad: ModalidadAtencion;
      clienteNombre: string;
      clienteCelular: string | null;
      total: number;
      motivoCancelacion?: string | null;
    };

    return {
      codigo: data.codigo,
      estado: data.estado,
      modalidad: data.modalidad,
      clienteNombre: data.clienteNombre,
      celular: data.clienteCelular ?? '',
      total: Number(data.total),
      motivoCancelacion: data.motivoCancelacion ?? null,
    };
  }
}
