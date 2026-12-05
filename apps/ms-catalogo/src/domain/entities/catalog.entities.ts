import { ModoApertura } from '@lajulita/shared-contracts';

export interface PresentationEntity {
  id: string;
  productId: string;
  nombre: string;
  precio: number;
  orden: number;
  disponible: boolean;
}

export interface ProductEntity {
  id: string;
  categoryId: string;
  nombre: string;
  slug: string;
  descripcion: string | null;
  imagenUrl: string | null;
  etiqueta?: string | null;
  destacado: boolean;
  disponible: boolean;
  eliminado: boolean;
  presentations: PresentationEntity[];
}

export interface CategoryEntity {
  id: string;
  nombre: string;
  slug: string;
  orden: number;
  activo: boolean;
}

export interface AddonEntity {
  id: string;
  nombre: string;
  precio: number;
  disponible: boolean;
  categoryIds: string[];
}

export interface RedesSociales {
  instagram?: string;
  facebook?: string;
  tiktok?: string;
}

export interface BusinessSettingsEntity {
  id: string;
  nombreComercial: string;
  direccion: string;
  googleMapsUrl?: string | null;
  telefono: string;
  whatsappNumero: string;
  correo: string;
  redesSociales?: RedesSociales | null;
  yapeNumero: string;
  yapeTitular: string;
  yapeQrUrl: string;
  deliveryFee: number;
  tiempoEstimadoMin: number;
  modoApertura?: ModoApertura;
}

export interface BusinessScheduleEntity {
  diaSemana: number;
  abierto: boolean;
  horaInicio: string;
  horaFin: string;
}
