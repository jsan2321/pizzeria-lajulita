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

export interface BusinessSettingsEntity {
  id: string;
  nombreComercial: string;
  direccion: string;
  telefono: string;
  whatsappNumero: string;
  correo: string;
  yapeNumero: string;
  yapeTitular: string;
  yapeQrUrl: string;
  deliveryFee: number;
  tiempoEstimadoMin: number;
}

export interface BusinessScheduleEntity {
  diaSemana: number;
  abierto: boolean;
  horaInicio: string;
  horaFin: string;
}
