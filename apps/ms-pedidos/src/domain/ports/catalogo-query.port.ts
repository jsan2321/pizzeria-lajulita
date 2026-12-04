export const CATALOGO_QUERY_PORT = Symbol('CATALOGO_QUERY_PORT');

export interface ValidateCatalogItemInput {
  productId?: string;
  presentationId: string;
  cantidad: number;
  addonIds?: string[];
}

export interface ValidatedCatalogAddon {
  id: string;
  nombre: string;
  precio: number;
}

export interface ValidatedCatalogItem {
  productId: string;
  productNombre: string;
  presentationId: string;
  presentationNombre: string;
  categoryId?: string | null;
  cantidad: number;
  precioUnitario: number;
  addons: ValidatedCatalogAddon[];
  subtotal: number;
}

export interface ValidatedCatalogResult {
  items: ValidatedCatalogItem[];
  subtotal: number;
  deliveryFee: number;
  abiertoAhora: boolean;
}

export interface CatalogoQueryPort {
  validateItems(items: ValidateCatalogItemInput[]): Promise<ValidatedCatalogResult>;
}
