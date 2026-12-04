import { EstadoPago, MetodoPago, MomentoPago } from '@lajulita/shared-contracts';
import { DomainException } from '../exceptions/domain.exception';
import { Dinero } from '../value-objects/pedido.vos';

export interface PagoProps {
  id?: string;
  metodo: MetodoPago;
  momento: MomentoPago;
  estado: EstadoPago;
  monto: number;
  referenciaYape?: string | null;
  motivoAnulacion?: string | null;
  motivoDevolucion?: string | null;
  registradoPorId?: string | null;
  confirmadoPorId?: string | null;
  confirmadoPorNombre?: string | null;
  confirmadoEn?: Date | null;
  devueltoEn?: Date | null;
  creadoEn?: Date;
}

/**
 * Entidad Pago que encapsula las reglas de confirmación, anulación y devolución (RN-20..RN-26, RN-50).
 */
export class Pago {
  public readonly id?: string;
  public readonly metodo: MetodoPago;
  public readonly momento: MomentoPago;
  public estado: EstadoPago;
  public monto: number;
  public referenciaYape: string | null;
  public motivoAnulacion: string | null;
  public motivoDevolucion: string | null;
  public readonly registradoPorId: string | null;
  public confirmadoPorId: string | null;
  public confirmadoPorNombre: string | null;
  public confirmadoEn: Date | null;
  public devueltoEn: Date | null;
  public readonly creadoEn: Date;

  constructor(props: PagoProps) {
    this.id = props.id;
    this.metodo = props.metodo;
    this.momento = props.momento;
    this.estado = props.estado;
    this.monto = Dinero.de(props.monto).valor;
    this.referenciaYape = props.referenciaYape ?? null;
    this.motivoAnulacion = props.motivoAnulacion ?? null;
    this.motivoDevolucion = props.motivoDevolucion ?? null;
    this.registradoPorId = props.registradoPorId ?? null;
    this.confirmadoPorId = props.confirmadoPorId ?? null;
    this.confirmadoPorNombre = props.confirmadoPorNombre ?? null;
    this.confirmadoEn = props.confirmadoEn ?? null;
    this.devueltoEn = props.devueltoEn ?? null;
    this.creadoEn = props.creadoEn ?? new Date();
  }

  get estaActivo(): boolean {
    return (
      this.estado === EstadoPago.PENDIENTE ||
      this.estado === EstadoPago.CONFIRMADO
    );
  }

  confirmar(
    actorId: string,
    actorNombre: string,
    referenciaYape?: string,
    ahora: Date = new Date(),
  ): void {
    if (this.estado !== EstadoPago.PENDIENTE) {
      throw new DomainException(
        'CONFLICT',
        `Solo se puede confirmar un pago en estado PENDIENTE (actual: ${this.estado}).`,
        'PAYMENT_NOT_PENDING',
      );
    }

    const refLimpia = referenciaYape?.trim();
    if (refLimpia && this.metodo !== MetodoPago.YAPE) {
      throw new DomainException(
        'BAD_REQUEST',
        'La referencia de operación Yape solo aplica a pagos con método YAPE.',
        'INVALID_YAPE_REFERENCE',
      );
    }

    this.estado = EstadoPago.CONFIRMADO;
    this.referenciaYape = refLimpia || this.referenciaYape;
    this.confirmadoPorId = actorId;
    this.confirmadoPorNombre = actorNombre;
    this.confirmadoEn = ahora;
  }

  /**
   * RN-25: Solo un pago PENDIENTE puede pasar a ANULADO con motivo obligatorio.
   */
  anular(motivo: string): void {
    if (this.estado !== EstadoPago.PENDIENTE) {
      throw new DomainException(
        'CONFLICT',
        'Un pago ya confirmado o cerrado no puede anularse; si corresponde, registre una devolución.',
        'CONFIRMED_PAYMENT_IMMUTABLE',
      );
    }

    const motivoLimpio = motivo.trim();
    if (!motivoLimpio) {
      throw new DomainException(
        'BAD_REQUEST',
        'El motivo de anulación del pago es obligatorio.',
        'VOID_REASON_REQUIRED',
      );
    }

    this.estado = EstadoPago.ANULADO;
    this.motivoAnulacion = motivoLimpio;
  }

  /**
   * RN-26: Solo un pago CONFIRMADO puede marcarse como DEVUELTO tras cancelar el pedido.
   */
  marcarDevuelto(motivo: string, ahora: Date = new Date()): void {
    if (this.estado !== EstadoPago.CONFIRMADO) {
      throw new DomainException(
        'CONFLICT',
        'Solo se puede registrar devolución sobre un pago que fue CONFIRMADO.',
        'REFUND_REQUIRES_CONFIRMED_PAYMENT',
      );
    }

    const motivoLimpio = motivo.trim();
    if (!motivoLimpio) {
      throw new DomainException(
        'BAD_REQUEST',
        'El motivo de devolución es obligatorio.',
        'REFUND_REASON_REQUIRED',
      );
    }

    this.estado = EstadoPago.DEVUELTO;
    this.motivoDevolucion = motivoLimpio;
    this.devueltoEn = ahora;
  }
}
