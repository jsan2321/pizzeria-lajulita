import { DomainException } from '../domain/exceptions/domain.exception';
import { OrderLookupPort } from '../domain/ports/notificaciones.ports';
import { PlantillaWhatsAppResolver } from '../domain/strategy/whatsapp-template.strategy';

export class GenerarWhatsAppLinkUseCase {
  constructor(private readonly orderLookup: OrderLookupPort) {}

  async execute(orderId: string, authHeader?: string) {
    const order = await this.orderLookup.getOrderForWhatsApp(orderId, authHeader);
    if (!order) {
      throw new DomainException(
        'NOT_FOUND',
        `Pedido no encontrado: ${orderId}`,
        'ORDER_NOT_FOUND',
      );
    }
    if (!order.celular) {
      throw new DomainException(
        'BAD_REQUEST',
        'El pedido no tiene un número celular registrado para enviar WhatsApp.',
        'CLIENT_PHONE_MISSING',
      );
    }

    const result = PlantillaWhatsAppResolver.construirUrl(order);
    return {
      orderId,
      codigo: order.codigo,
      estado: order.estado,
      ...result,
    };
  }
}
