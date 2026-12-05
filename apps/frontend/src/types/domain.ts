export type RolUsuario = 'ADMIN' | 'CAJERO' | 'COCINA';
export type OrigenPedido = 'WEB' | 'WHATSAPP' | 'TELEFONO' | 'LOCAL';
export type ModalidadAtencion = 'RECOJO' | 'DELIVERY' | 'EN_LOCAL';
export type EstadoPedido =
  | 'PENDIENTE'
  | 'CONFIRMADO'
  | 'EN_PREPARACION'
  | 'LISTO'
  | 'ENTREGADO'
  | 'CANCELADO';
export type EstadoPago = 'PENDIENTE' | 'CONFIRMADO' | 'ANULADO' | 'DEVUELTO';
export type MomentoPago = 'ANTICIPADO' | 'AL_RECOGER' | 'AL_FINALIZAR_CONSUMO';
export type MetodoPago = 'YAPE' | 'EFECTIVO';
export type ModoApertura = 'ABIERTO' | 'CERRADO' | 'SEGUN_HORARIO';

export interface StaffUser {
  id: string;
  nombre: string;
  username: string;
  rol: RolUsuario;
  activo: boolean;
  mustChangePassword: boolean;
  failedAttempts?: number;
  lockedUntil?: string | null;
  createdAt?: string;
}

export interface Category {
  id: string;
  nombre: string;
  slug: string;
  orden: number;
  activo: boolean;
}

export interface Presentation {
  id: string;
  productId: string;
  nombre: string;
  precio: number;
  orden: number;
  disponible: boolean;
}

export interface Addon {
  id: string;
  nombre: string;
  precio: number;
  disponible: boolean;
  categoryIds: string[];
}

export interface Product {
  id: string;
  categoryId: string;
  nombre: string;
  slug: string;
  descripcion: string | null;
  imagenUrl: string | null;
  etiqueta?: string | null;
  destacado: boolean;
  disponible: boolean;
  eliminado?: boolean;
  precioDesde?: number;
  presentations: Presentation[];
  addons?: Addon[];
}

export interface BusinessSettings {
  id: string;
  nombreComercial: string;
  direccion: string;
  googleMapsUrl?: string | null;
  telefono: string;
  whatsappNumero: string;
  correo: string;
  redesSociales?: {
    instagram?: string;
    facebook?: string;
    tiktok?: string;
  } | null;
  yapeNumero: string;
  yapeTitular: string;
  yapeQrUrl: string;
  deliveryFee: number;
  tiempoEstimadoMin: number;
  modoApertura?: ModoApertura;
}

export interface BusinessSchedule {
  diaSemana: number;
  abierto: boolean;
  horaInicio: string;
  horaFin: string;
}

export interface BusinessInfo {
  settings: BusinessSettings | null;
  schedules: BusinessSchedule[];
  abiertoAhora: boolean;
}

export interface CartAddon {
  id: string;
  nombre: string;
  precio: number;
}

export interface CartItem {
  key: string;
  productId: string;
  productNombre: string;
  presentationId: string;
  presentationNombre: string;
  precioBase: number;
  cantidad: number;
  ingredientesRemovidos: string[];
  adicionales: CartAddon[];
  observaciones: string;
}

export interface PagoView {
  id?: string;
  metodo: MetodoPago;
  momento: MomentoPago;
  estado: EstadoPago;
  monto: number;
  referenciaYape: string | null;
  motivoAnulacion: string | null;
  motivoDevolucion: string | null;
  confirmadoPorNombre: string | null;
  confirmadoEn: string | null;
  devueltoEn: string | null;
  creadoEn: string;
}

export interface PedidoItemView {
  id?: string;
  productId: string;
  presentationId: string;
  categoryId: string | null;
  nombreSnapshot: string;
  presentacionSnapshot: string;
  precioBaseSnapshot: number;
  ingredientesRemovidos: string[];
  adicionalesSnapshot: CartAddon[];
  observaciones: string | null;
  cantidad: number;
  precioUnitarioSnapshot: number;
  subtotal: number;
}

export interface AuditEntry {
  id?: string;
  accion: string;
  estadoOrigen: string | null;
  estadoDestino: string | null;
  usuarioId: string | null;
  usuarioNombre: string;
  motivo: string | null;
  detalle: string | null;
  ocurridoEn: string;
}

export interface PedidoOperativo {
  id: string;
  codigo: string;
  origen: OrigenPedido;
  modalidad: ModalidadAtencion;
  estado: EstadoPedido;
  clienteNombre: string;
  clienteCelular: string | null;
  direccion: string | null;
  referencia: string | null;
  mesa: string | null;
  total: number;
  modificadoParaCocina: boolean;
  notaModificacion: string | null;
  requiereAjustePago: boolean;
  motivoCancelacion: string | null;
  canceladoPorNombre: string | null;
  creadoEn: string;
  confirmadoEn: string | null;
  enPreparacionEn: string | null;
  listoEn: string | null;
  entregadoEn: string | null;
  canceladoEn: string | null;
  pagoActivo: PagoView | null;
  items: PedidoItemView[];
  pagos?: PagoView[];
  auditoria?: AuditEntry[];
}

export interface PedidoSeguimientoPublico {
  codigo: string;
  estado: EstadoPedido;
  modalidad: ModalidadAtencion;
  origen: OrigenPedido;
  clienteNombre: string;
  total: number;
  creadoEn: string;
  confirmadoEn: string | null;
  enPreparacionEn: string | null;
  listoEn: string | null;
  entregadoEn: string | null;
  canceladoEn: string | null;
  motivoCancelacion: string | null;
  pago: {
    metodo: MetodoPago;
    momento: MomentoPago;
    estado: EstadoPago;
    monto: number;
  } | null;
  items: Array<{
    nombre: string;
    presentacion: string;
    cantidad: number;
    ingredientesRemovidos: string[];
    adicionales: Array<{ nombre: string; precio: number }>;
    observaciones: string | null;
    subtotal: number;
  }>;
}

export interface DashboardMetrics {
  rango: { desde: string; hasta: string; zonaHoraria: string };
  ventasNetas: number;
  totalPedidos: number;
  ticketPromedio: number;
  devolucionesTotal: number;
  totalCancelados: number;
  ventasPorDia: Array<{ fecha: string; pedidos: number; total: number }>;
  top5Productos: Array<{
    productId: string;
    nombre: string;
    cantidadTotal: number;
    ingresosTotal: number;
  }>;
  porEstado?: Array<{ estado: EstadoPedido; cantidad: number }>;
  porModalidad?: Array<{
    modalidad: ModalidadAtencion;
    pedidos: number;
    total: number;
  }>;
  porMetodoPago?: Array<{
    metodo: string;
    pagos: number;
    total: number;
  }>;
  cancelaciones: Array<{
    id: string;
    codigo: string;
    modalidad: ModalidadAtencion;
    total: number;
    motivoCancelacion: string | null;
    canceladoPorNombre: string | null;
    canceladoEn: string | null;
    estadoPago: EstadoPago | null;
  }>;
}

export interface AlertaSse {
  id: string;
  eventId: string;
  orderCodigo: string;
  targetRole: RolUsuario;
  titulo: string;
  mensaje: string;
  leida: boolean;
  createdAt: string;
}
