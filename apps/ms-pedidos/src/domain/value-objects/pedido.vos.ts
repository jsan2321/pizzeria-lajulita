import { DomainException } from '../exceptions/domain.exception';

/**
 * Objeto de valor para montos monetarios en soles (S/) con 2 decimales (RN-13).
 */
export class Dinero {
  private constructor(public readonly valor: number) {}

  static de(monto: number): Dinero {
    if (!Number.isFinite(monto) || monto < 0) {
      throw new DomainException(
        'BAD_REQUEST',
        'El monto monetario debe ser un número válido mayor o igual a cero.',
        'INVALID_MONEY_AMOUNT',
      );
    }
    return new Dinero(Number(monto.toFixed(2)));
  }

  sumar(otro: Dinero): Dinero {
    return Dinero.de(this.valor + otro.valor);
  }

  multiplicar(cantidad: number): Dinero {
    if (!Number.isInteger(cantidad) || cantidad < 1) {
      throw new DomainException(
        'BAD_REQUEST',
        'La cantidad debe ser un entero mayor o igual a 1.',
        'INVALID_QUANTITY',
      );
    }
    return Dinero.de(this.valor * cantidad);
  }
}

/**
 * Contacto de cliente por celular peruano (9 dígitos iniciado en 9)
 * o nombre de usuario de WhatsApp (@usuario) (RN-04).
 */
export class CelularPeruano {
  private static readonly PHONE_REGEX = /^9\d{8}$/;
  private static readonly USERNAME_REGEX = /^@?[a-zA-Z0-9._]{3,35}$/;

  private constructor(public readonly valor: string) {}

  static crear(raw: string): CelularPeruano {
    const limpio = raw.replace(/\s+/g, '').trim();
    if (CelularPeruano.PHONE_REGEX.test(limpio)) {
      return new CelularPeruano(limpio);
    }

    const sinArroba = limpio.replace(/^@+/, '');
    const tieneLetra = /[a-zA-Z]/.test(sinArroba);
    if (tieneLetra && CelularPeruano.USERNAME_REGEX.test(limpio)) {
      return new CelularPeruano(`@${sinArroba.toLowerCase()}`);
    }

    throw new DomainException(
      'BAD_REQUEST',
      'Ingresa un celular peruano de 9 dígitos (iniciado en 9) o un usuario de WhatsApp válido (ej. @usuario).',
      'INVALID_PERUVIAN_PHONE',
    );
  }
}

/**
 * Código legible de pedido (Ej: JUL-1001).
 */
export class CodigoPedido {
  private constructor(public readonly valor: string) {}

  static desdeCorrelativo(correlativo: number): CodigoPedido {
    const numero = 1000 + correlativo;
    return new CodigoPedido(`JUL-${numero}`);
  }

  static crear(raw: string): CodigoPedido {
    const limpio = raw.trim().toUpperCase();
    if (!limpio || limpio.length > 20) {
      throw new DomainException(
        'BAD_REQUEST',
        'El código de pedido no es válido.',
        'INVALID_ORDER_CODE',
      );
    }
    return new CodigoPedido(limpio);
  }
}
