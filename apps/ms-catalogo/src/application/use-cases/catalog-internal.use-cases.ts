import { DomainException } from '../../domain/exceptions/domain.exception';
import { CatalogRepositoryPort } from '../../domain/ports/catalog.ports';

export interface ValidateItemRequest {
  presentationId: string;
  cantidad: number;
  addonIds?: string[];
}

export interface ValidatedItemResult {
  productId: string;
  productNombre: string;
  presentationId: string;
  presentationNombre: string;
  cantidad: number;
  precioUnitario: number;
  addons: Array<{ id: string; nombre: string; precio: number }>;
  subtotal: number;
}

export class CatalogInternalUseCases {
  constructor(private readonly repo: CatalogRepositoryPort) {}

  async validateItems(items: ValidateItemRequest[]): Promise<{
    items: ValidatedItemResult[];
    subtotal: number;
    deliveryFee: number;
  }> {
    if (!items.length) {
      throw new DomainException('BAD_REQUEST', 'Debe enviar al menos un ítem para validar');
    }

    const validated: ValidatedItemResult[] = [];
    let totalSubtotal = 0;

    for (const item of items) {
      if (item.cantidad < 1) {
        throw new DomainException('BAD_REQUEST', 'La cantidad mínima por ítem es 1');
      }

      const found = await this.repo.findPresentationWithProduct(item.presentationId);
      if (!found) {
        throw new DomainException(
          'NOT_FOUND',
          `Presentación no encontrada: ${item.presentationId}`,
        );
      }

      if (!found.product.disponible || !found.presentation.disponible) {
        throw new DomainException(
          'CONFLICT',
          `El producto ${found.product.nombre} (${found.presentation.nombre}) no está disponible`,
        );
      }

      const addonIds = item.addonIds ?? [];
      const addons = addonIds.length ? await this.repo.findAddonsByIds(addonIds) : [];
      if (addons.length !== addonIds.length) {
        throw new DomainException('BAD_REQUEST', 'Uno o más adicionales no existen');
      }

      const unavailableAddon = addons.find((a) => !a.disponible);
      if (unavailableAddon) {
        throw new DomainException(
          'CONFLICT',
          `El adicional ${unavailableAddon.nombre} no está disponible`,
        );
      }

      const addonsSum = addons.reduce((acc, a) => acc + a.precio, 0);
      const unitWithAddons = Number((found.presentation.precio + addonsSum).toFixed(2));
      const itemSubtotal = Number((unitWithAddons * item.cantidad).toFixed(2));
      totalSubtotal = Number((totalSubtotal + itemSubtotal).toFixed(2));

      validated.push({
        productId: found.product.id,
        productNombre: found.product.nombre,
        presentationId: found.presentation.id,
        presentationNombre: found.presentation.nombre,
        cantidad: item.cantidad,
        precioUnitario: found.presentation.precio,
        addons: addons.map((a) => ({ id: a.id, nombre: a.nombre, precio: a.precio })),
        subtotal: itemSubtotal,
      });
    }

    const settings = await this.repo.getBusinessSettings();
    const deliveryFee = settings ? settings.deliveryFee : 5;

    return {
      items: validated,
      subtotal: totalSubtotal,
      deliveryFee,
    };
  }
}
