import {
  MetodoPago,
  ModalidadAtencion,
  MomentoPago,
  OrigenPedido,
} from '@lajulita/shared-contracts';
import { DomainException } from '../exceptions/domain.exception';

/**
 * Contrato del patrón Strategy para validar combinaciones de pago por modalidad y origen (RN-22).
 */
export interface EstrategiaValidacionPago {
  readonly modalidad: ModalidadAtencion;
  validar(metodo: MetodoPago, momento: MomentoPago, origen?: OrigenPedido): void;
}

/**
 * DELIVERY: únicamente ANTICIPADO con YAPE (RN-22).
 */
export class EstrategiaPagoDelivery implements EstrategiaValidacionPago {
  readonly modalidad = ModalidadAtencion.DELIVERY;

  validar(metodo: MetodoPago, momento: MomentoPago): void {
    if (momento !== MomentoPago.ANTICIPADO || metodo !== MetodoPago.YAPE) {
      throw new DomainException(
        'BAD_REQUEST',
        'Para modalidad DELIVERY solo se admite pago ANTICIPADO mediante YAPE.',
        'INVALID_PAYMENT_COMBINATION',
      );
    }
  }
}

/**
 * RECOJO:
 * - En canales remotos (WEB, WHATSAPP, TELEFONO): únicamente ANTICIPADO con YAPE (seguridad anti-pedidos falsos).
 * - En mostrador presencial (LOCAL): ANTICIPADO con YAPE o EFECTIVO.
 */
export class EstrategiaPagoRecojo implements EstrategiaValidacionPago {
  readonly modalidad = ModalidadAtencion.RECOJO;

  validar(metodo: MetodoPago, momento: MomentoPago, origen?: OrigenPedido): void {
    if (momento !== MomentoPago.ANTICIPADO) {
      throw new DomainException(
        'BAD_REQUEST',
        'Para modalidad RECOJO el pago debe ser ANTICIPADO.',
        'INVALID_PAYMENT_COMBINATION',
      );
    }

    if (origen === OrigenPedido.LOCAL) {
      if (metodo !== MetodoPago.YAPE && metodo !== MetodoPago.EFECTIVO) {
        throw new DomainException(
          'BAD_REQUEST',
          'En mostrador (LOCAL) para llevar solo se admite YAPE o EFECTIVO.',
          'INVALID_PAYMENT_COMBINATION',
        );
      }
      return;
    }

    if (metodo !== MetodoPago.YAPE) {
      throw new DomainException(
        'BAD_REQUEST',
        'Para pedidos remotos (Web, WhatsApp o Teléfono) para recoger solo se admite YAPE anticipado.',
        'INVALID_PAYMENT_COMBINATION',
      );
    }
  }
}

/**
 * EN_LOCAL: ANTICIPADO o AL_FINALIZAR_CONSUMO con YAPE o EFECTIVO (RN-22).
 */
export class EstrategiaPagoLocal implements EstrategiaValidacionPago {
  readonly modalidad = ModalidadAtencion.EN_LOCAL;

  validar(metodo: MetodoPago, momento: MomentoPago): void {
    if (
      momento !== MomentoPago.ANTICIPADO &&
      momento !== MomentoPago.AL_FINALIZAR_CONSUMO
    ) {
      throw new DomainException(
        'BAD_REQUEST',
        'La modalidad EN_LOCAL solo admite momento de pago ANTICIPADO o AL_FINALIZAR_CONSUMO.',
        'INVALID_PAYMENT_COMBINATION',
      );
    }

    if (metodo !== MetodoPago.YAPE && metodo !== MetodoPago.EFECTIVO) {
      throw new DomainException(
        'BAD_REQUEST',
        'En EN_LOCAL solo se admite YAPE o EFECTIVO.',
        'INVALID_PAYMENT_COMBINATION',
      );
    }
  }
}

/**
 * Resuelve la estrategia de validación correspondiente a la modalidad del pedido.
 */
export class ValidadorPagoResolver {
  private static readonly ESTRATEGIAS: Record<
    ModalidadAtencion,
    EstrategiaValidacionPago
  > = {
    [ModalidadAtencion.DELIVERY]: new EstrategiaPagoDelivery(),
    [ModalidadAtencion.RECOJO]: new EstrategiaPagoRecojo(),
    [ModalidadAtencion.EN_LOCAL]: new EstrategiaPagoLocal(),
  };

  static validar(
    modalidad: ModalidadAtencion,
    metodo: MetodoPago,
    momento: MomentoPago,
    origen?: OrigenPedido,
  ): void {
    const estrategia = ValidadorPagoResolver.ESTRATEGIAS[modalidad];
    if (!estrategia) {
      throw new DomainException(
        'BAD_REQUEST',
        `Modalidad de atención no soportada: ${modalidad}`,
        'INVALID_MODALIDAD',
      );
    }
    estrategia.validar(metodo, momento, origen);
  }
}
