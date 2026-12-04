import { DomainException } from '../exceptions/domain.exception';
import { Dinero } from '../value-objects/pedido.vos';

export interface AdicionalSnapshot {
  id: string;
  nombre: string;
  precio: number;
}

export interface ItemPedidoProps {
  id?: string;
  productId: string;
  presentationId: string;
  categoryId?: string | null;
  nombreSnapshot: string;
  presentacionSnapshot: string;
  precioBaseSnapshot: number;
  ingredientesRemovidos: string[];
  adicionalesSnapshot: AdicionalSnapshot[];
  observaciones?: string | null;
  cantidad: number;
  precioUnitarioSnapshot?: number;
  subtotal?: number;
}

/**
 * Snapshot histórico inmutable de un ítem del pedido (RN-13, RN-14, RN-18, RN-19).
 */
export class ItemPedido {
  public readonly id?: string;
  public readonly productId: string;
  public readonly presentationId: string;
  public readonly categoryId: string | null;
  public readonly nombreSnapshot: string;
  public readonly presentacionSnapshot: string;
  public readonly precioBaseSnapshot: number;
  public readonly ingredientesRemovidos: string[];
  public readonly adicionalesSnapshot: AdicionalSnapshot[];
  public readonly observaciones: string | null;
  public readonly cantidad: number;
  public readonly precioUnitarioSnapshot: number;
  public readonly subtotal: number;

  private constructor(props: Required<Omit<ItemPedidoProps, 'id'>> & { id?: string }) {
    this.id = props.id;
    this.productId = props.productId;
    this.presentationId = props.presentationId;
    this.categoryId = props.categoryId;
    this.nombreSnapshot = props.nombreSnapshot;
    this.presentacionSnapshot = props.presentacionSnapshot;
    this.precioBaseSnapshot = props.precioBaseSnapshot;
    this.ingredientesRemovidos = props.ingredientesRemovidos;
    this.adicionalesSnapshot = props.adicionalesSnapshot;
    this.observaciones = props.observaciones;
    this.cantidad = props.cantidad;
    this.precioUnitarioSnapshot = props.precioUnitarioSnapshot;
    this.subtotal = props.subtotal;
  }

  /**
   * Construye un ítem recalculando unitario y subtotal desde precios autoritativos (RN-13, RN-15).
   * La exclusión de ingredientes y las observaciones no modifican el precio (RN-18, RN-19).
   */
  static crearDesdeCatalogo(props: ItemPedidoProps): ItemPedido {
    if (!Number.isInteger(props.cantidad) || props.cantidad < 1) {
      throw new DomainException(
        'BAD_REQUEST',
        'Cada ítem debe tener una cantidad entera mayor o igual a 1.',
        'INVALID_ITEM_QUANTITY',
      );
    }

    const precioBase = Dinero.de(props.precioBaseSnapshot);
    const adicionales = (props.adicionalesSnapshot ?? []).map((a) => ({
      id: a.id,
      nombre: a.nombre,
      precio: Dinero.de(a.precio).valor,
    }));

    const sumaAdicionales = adicionales.reduce(
      (acc, a) => acc.sumar(Dinero.de(a.precio)),
      Dinero.de(0),
    );
    const precioUnitario = precioBase.sumar(sumaAdicionales);
    const subtotal = precioUnitario.multiplicar(props.cantidad);

    const obsLimpia = props.observaciones?.trim();

    return new ItemPedido({
      id: props.id,
      productId: props.productId,
      presentationId: props.presentationId,
      categoryId: props.categoryId ?? null,
      nombreSnapshot: props.nombreSnapshot,
      presentacionSnapshot: props.presentacionSnapshot,
      precioBaseSnapshot: precioBase.valor,
      ingredientesRemovidos: [...(props.ingredientesRemovidos ?? [])].map((s) => s.trim()).filter(Boolean),
      adicionalesSnapshot: adicionales,
      observaciones: obsLimpia ? obsLimpia : null,
      cantidad: props.cantidad,
      precioUnitarioSnapshot: precioUnitario.valor,
      subtotal: subtotal.valor,
    });
  }

  /**
   * Rehidrata un snapshot histórico existente sin recalcular contra catálogo (RN-14).
   */
  static rehidratar(props: ItemPedidoProps): ItemPedido {
    return new ItemPedido({
      id: props.id,
      productId: props.productId,
      presentationId: props.presentationId,
      categoryId: props.categoryId ?? null,
      nombreSnapshot: props.nombreSnapshot,
      presentacionSnapshot: props.presentacionSnapshot,
      precioBaseSnapshot: Number(props.precioBaseSnapshot),
      ingredientesRemovidos: props.ingredientesRemovidos ?? [],
      adicionalesSnapshot: props.adicionalesSnapshot ?? [],
      observaciones: props.observaciones ?? null,
      cantidad: props.cantidad,
      precioUnitarioSnapshot: Number(props.precioUnitarioSnapshot ?? props.precioBaseSnapshot),
      subtotal: Number(props.subtotal ?? 0),
    });
  }
}
