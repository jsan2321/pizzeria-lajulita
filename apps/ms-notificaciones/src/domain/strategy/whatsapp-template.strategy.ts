import { EstadoPedido, ModalidadAtencion } from '@lajulita/shared-contracts';

export interface DatosPedidoWhatsApp {
  codigo: string;
  estado: EstadoPedido;
  modalidad: ModalidadAtencion;
  clienteNombre: string;
  celular: string;
  total: number;
  motivoCancelacion?: string | null;
}

export interface PlantillaWhatsAppStrategy {
  readonly estado: EstadoPedido;
  construirMensaje(datos: DatosPedidoWhatsApp): string;
}

class PlantillaPendiente implements PlantillaWhatsAppStrategy {
  readonly estado = EstadoPedido.PENDIENTE;
  construirMensaje(d: DatosPedidoWhatsApp): string {
    return `¡Hola ${d.clienteNombre}! Hemos recibido tu pedido *${d.codigo}* en Pizzería La Julita por *S/ ${d.total.toFixed(2)}*. En breve confirmaremos tu pedido.`;
  }
}

class PlantillaConfirmado implements PlantillaWhatsAppStrategy {
  readonly estado = EstadoPedido.CONFIRMADO;
  construirMensaje(d: DatosPedidoWhatsApp): string {
    return `¡Hola ${d.clienteNombre}! Tu pedido *${d.codigo}* en Pizzería La Julita ha sido *confirmado* y pasó a nuestro horno de leña.`;
  }
}

class PlantillaEnPreparacion implements PlantillaWhatsAppStrategy {
  readonly estado = EstadoPedido.EN_PREPARACION;
  construirMensaje(d: DatosPedidoWhatsApp): string {
    return `¡Hola ${d.clienteNombre}! Tu pedido *${d.codigo}* ya se encuentra *en preparación* en Pizzería La Julita.`;
  }
}

class PlantillaListo implements PlantillaWhatsAppStrategy {
  readonly estado = EstadoPedido.LISTO;
  construirMensaje(d: DatosPedidoWhatsApp): string {
    if (d.modalidad === ModalidadAtencion.DELIVERY) {
      return `¡Hola ${d.clienteNombre}! Tu pedido *${d.codigo}* está *LISTO* y saldrá en breve con nuestro repartidor hacia tu dirección.`;
    }
    return `¡Hola ${d.clienteNombre}! Tu pedido *${d.codigo}* está *LISTO* para recoger en nuestro local (Calle Artemio Molina 110, Chincha Alta).`;
  }
}

class PlantillaEntregado implements PlantillaWhatsAppStrategy {
  readonly estado = EstadoPedido.ENTREGADO;
  construirMensaje(d: DatosPedidoWhatsApp): string {
    return `¡Gracias por tu preferencia, ${d.clienteNombre}! Tu pedido *${d.codigo}* ha sido entregado. ¡Esperamos que disfrutes tu pizza!`;
  }
}

class PlantillaCancelado implements PlantillaWhatsAppStrategy {
  readonly estado = EstadoPedido.CANCELADO;
  construirMensaje(d: DatosPedidoWhatsApp): string {
    const motivo = d.motivoCancelacion ? ` Motivo: ${d.motivoCancelacion}.` : '';
    return `Hola ${d.clienteNombre}, lamentamos informarte que tu pedido *${d.codigo}* fue cancelado.${motivo} Si tienes dudas, escríbenos por este medio.`;
  }
}

/**
 * Patrón Strategy para generar enlaces profundos wa.me contextuales (RF-45, RN-42).
 */
export class PlantillaWhatsAppResolver {
  private static readonly ESTRATEGIAS: Record<EstadoPedido, PlantillaWhatsAppStrategy> = {
    [EstadoPedido.PENDIENTE]: new PlantillaPendiente(),
    [EstadoPedido.CONFIRMADO]: new PlantillaConfirmado(),
    [EstadoPedido.EN_PREPARACION]: new PlantillaEnPreparacion(),
    [EstadoPedido.LISTO]: new PlantillaListo(),
    [EstadoPedido.ENTREGADO]: new PlantillaEntregado(),
    [EstadoPedido.CANCELADO]: new PlantillaCancelado(),
  };

  static construirUrl(datos: DatosPedidoWhatsApp): {
    url: string;
    mensaje: string;
    telefono: string;
  } {
    const estrategia = PlantillaWhatsAppResolver.ESTRATEGIAS[datos.estado];
    const mensaje = estrategia.construirMensaje(datos);
    const raw = datos.celular.trim();
    const digitsOnly = raw.replace(/\D/g, '');

    // Si es número telefónico (9 dígitos o con prefijo 51), usa wa.me/51...; si es @usuario, usa wa.me/<usuario>
    let destino: string;
    if (/^9\d{8}$/.test(digitsOnly)) {
      destino = `51${digitsOnly}`;
    } else if (/^51\d{9}$/.test(digitsOnly) && !/[a-zA-Z]/.test(raw)) {
      destino = digitsOnly;
    } else {
      destino = raw.replace(/^@+/, '');
    }

    const url = `https://wa.me/${encodeURIComponent(destino)}?text=${encodeURIComponent(mensaje)}`;
    return { url, mensaje, telefono: destino };
  }
}
