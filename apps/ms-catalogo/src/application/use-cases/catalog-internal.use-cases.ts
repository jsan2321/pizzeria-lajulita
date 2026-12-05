import { DomainException } from '../../domain/exceptions/domain.exception';
import { AddonRepositoryPort } from '../../domain/ports/addon.repository.port';
import { BusinessRepositoryPort } from '../../domain/ports/business.repository.port';
import { ProductRepositoryPort } from '../../domain/ports/product.repository.port';
import { isBusinessOpenNow } from '../../domain/services/catalog-domain.service';

export interface ValidateItemRequest {
  productId?: string;
  presentationId: string;
  cantidad?: number;
  quantity?: number;
  addonIds?: string[];
}

export interface ValidatedItemResult {
  productId: string;
  productNombre: string;
  presentationId: string;
  presentationNombre: string;
  categoryId: string;
  cantidad: number;
  precioUnitario: number;
  addons: Array<{ id: string; nombre: string; precio: number }>;
  subtotal: number;
}

export class CatalogInternalUseCases {
  constructor(
    private readonly productsRepo: ProductRepositoryPort,
    private readonly addonsRepo: AddonRepositoryPort,
    private readonly businessRepo: BusinessRepositoryPort,
  ) {}

  async validateItems(items: ValidateItemRequest[]): Promise<{
    items: ValidatedItemResult[];
    subtotal: number;
    deliveryFee: number;
    abiertoAhora: boolean;
  }> {
    if (!items.length) {
      throw new DomainException('BAD_REQUEST', 'Debe enviar al menos un ítem para validar.');
    }

    const validated: ValidatedItemResult[] = [];
    let totalSubtotal = 0;

    for (const item of items) {
      const cantidad = item.cantidad ?? item.quantity ?? 0;
      if (cantidad < 1) {
        throw new DomainException('BAD_REQUEST', 'La cantidad mínima por ítem es 1.');
      }

      const found = await this.productsRepo.findPresentationWithProduct(item.presentationId);
      if (!found || found.product.eliminado) {
        throw new DomainException(
          'NOT_FOUND',
          `Presentación no encontrada: ${item.presentationId}`,
          'PRESENTATION_NOT_FOUND',
        );
      }

      if (item.productId && item.productId !== found.product.id) {
        throw new DomainException(
          'BAD_REQUEST',
          'La presentación seleccionada no pertenece al producto indicado.',
        );
      }

      if (!found.product.disponible || !found.presentation.disponible) {
        throw new DomainException(
          'CONFLICT',
          `El producto ${found.product.nombre} (${found.presentation.nombre}) no está disponible.`,
          'PRODUCT_UNAVAILABLE',
        );
      }

      const uniqueAddonIds = Array.from(new Set(item.addonIds ?? []));
      const addons = uniqueAddonIds.length
        ? await this.addonsRepo.findByIds(uniqueAddonIds)
        : [];

      if (addons.length !== uniqueAddonIds.length) {
        throw new DomainException('BAD_REQUEST', 'Uno o más adicionales no existen.');
      }

      const incompatibleAddon = addons.find(
        (a) => a.categoryIds.length > 0 && !a.categoryIds.includes(found.product.categoryId),
      );
      if (incompatibleAddon) {
        throw new DomainException(
          'BAD_REQUEST',
          `El adicional "${incompatibleAddon.nombre}" no aplica a esta categoría.`,
        );
      }

      const unavailableAddon = addons.find((a) => !a.disponible);
      if (unavailableAddon) {
        throw new DomainException(
          'CONFLICT',
          `El adicional ${unavailableAddon.nombre} no está disponible.`,
          'ADDON_UNAVAILABLE',
        );
      }

      const addonsSum = addons.reduce((acc, a) => acc + a.precio, 0);
      const unitWithAddons = Number((found.presentation.precio + addonsSum).toFixed(2));
      const itemSubtotal = Number((unitWithAddons * cantidad).toFixed(2));
      totalSubtotal = Number((totalSubtotal + itemSubtotal).toFixed(2));

      validated.push({
        productId: found.product.id,
        productNombre: found.product.nombre,
        presentationId: found.presentation.id,
        presentationNombre: found.presentation.nombre,
        categoryId: found.product.categoryId,
        cantidad,
        precioUnitario: found.presentation.precio,
        addons: addons.map((a) => ({ id: a.id, nombre: a.nombre, precio: a.precio })),
        subtotal: itemSubtotal,
      });
    }

    const [settings, schedules] = await Promise.all([
      this.businessRepo.getSettings(),
      this.businessRepo.getSchedules(),
    ]);

    return {
      items: validated,
      subtotal: totalSubtotal,
      deliveryFee: settings ? settings.deliveryFee : 5,
      abiertoAhora: isBusinessOpenNow(schedules, new Date(), settings?.modoApertura),
    };
  }
}
