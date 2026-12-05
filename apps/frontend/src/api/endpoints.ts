import {
  Addon,
  AlertaSse,
  BusinessInfo,
  BusinessSchedule,
  BusinessSettings,
  Category,
  DashboardMetrics,
  MetodoPago,
  ModalidadAtencion,
  MomentoPago,
  OrigenPedido,
  PedidoOperativo,
  PedidoSeguimientoPublico,
  Product,
  RolUsuario,
  StaffUser,
} from '../types/domain';
import { apiRequest } from './httpClient';

export const authApi = {
  login: (username: string, password: string) =>
    apiRequest<{ accessToken: string; user: StaffUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  me: () => apiRequest<StaffUser>('/auth/me'),
  changePassword: (currentPassword: string, newPassword: string) =>
    apiRequest<StaffUser>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
};

export const usersApi = {
  list: (params?: { rol?: string; activo?: string; q?: string }) => {
    const qs = new URLSearchParams();
    if (params?.rol) qs.set('rol', params.rol);
    if (params?.activo) qs.set('activo', params.activo);
    if (params?.q) qs.set('q', params.q);
    qs.set('limit', '50');
    return apiRequest<{ items: StaffUser[]; total: number }>(`/users?${qs.toString()}`);
  },
  create: (body: {
    nombre: string;
    username: string;
    tempPassword: string;
    rol: RolUsuario;
  }) =>
    apiRequest<StaffUser>('/users', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  update: (id: string, body: { nombre?: string; rol?: RolUsuario }) =>
    apiRequest<StaffUser>(`/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  toggleStatus: (id: string, activo: boolean) =>
    apiRequest<StaffUser>(`/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ activo }),
    }),
  resetPassword: (id: string, tempPassword: string) =>
    apiRequest<StaffUser>(`/users/${id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ tempPassword }),
    }),
};

export const catalogApi = {
  getCategories: () => apiRequest<Category[]>('/catalog/public/categories'),
  getProducts: (params?: { categoria?: string; q?: string; destacado?: boolean }) => {
    const qs = new URLSearchParams();
    if (params?.categoria) qs.set('categoria', params.categoria);
    if (params?.q) qs.set('q', params.q);
    if (params?.destacado !== undefined) qs.set('destacado', String(params.destacado));
    const s = qs.toString();
    return apiRequest<Product[]>(`/catalog/public/products${s ? `?${s}` : ''}`);
  },
  getProductDetail: (id: string) =>
    apiRequest<Product>(`/catalog/public/products/${id}`),
  getBusinessInfo: () => apiRequest<BusinessInfo>('/catalog/public/business'),
  getManageAll: () =>
    apiRequest<{ categories: Category[]; products: Product[]; addons: Addon[] }>(
      '/catalog/manage/all',
    ),
  toggleProductAvailability: (id: string, disponible: boolean) =>
    apiRequest(`/catalog/availability/product/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ disponible }),
    }),
  togglePresentationAvailability: (id: string, disponible: boolean) =>
    apiRequest(`/catalog/availability/presentation/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ disponible }),
    }),
  toggleAddonAvailability: (id: string, disponible: boolean) =>
    apiRequest(`/catalog/availability/addon/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ disponible }),
    }),
  createProduct: (body: {
    categoryId: string;
    nombre: string;
    slug: string;
    descripcion?: string;
    imagenUrl?: string;
    etiqueta?: string;
    destacado?: boolean;
    presentations: Array<{ nombre: string; precio: number; orden: number }>;
  }) =>
    apiRequest<Product>('/catalog/admin/products', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateProduct: (id: string, body: Record<string, unknown>) =>
    apiRequest<Product>(`/catalog/admin/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deleteProduct: (id: string) =>
    apiRequest<void>(`/catalog/admin/products/${id}`, { method: 'DELETE' }),
  createCategory: (body: { nombre: string; slug: string; orden: number }) =>
    apiRequest<Category>('/catalog/admin/categories', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateCategory: (id: string, body: Partial<Category>) =>
    apiRequest<Category>(`/catalog/admin/categories/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  createAddon: (body: { nombre: string; precio: number; categoryIds: string[] }) =>
    apiRequest<Addon>('/catalog/admin/addons', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateAddon: (id: string, body: Partial<Addon>) =>
    apiRequest<Addon>(`/catalog/admin/addons/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  updateBusiness: (body: {
    settings?: Partial<BusinessSettings>;
    schedules?: BusinessSchedule[];
  }) =>
    apiRequest('/catalog/admin/business', {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
};

export interface OrderItemPayload {
  productId?: string;
  presentationId: string;
  cantidad: number;
  addonIds?: string[];
  ingredientesRemovidos?: string[];
  observaciones?: string;
}

export const ordersApi = {
  createPublic: (body: {
    modalidad: ModalidadAtencion;
    clienteNombre: string;
    clienteCelular: string;
    direccion?: string;
    referencia?: string;
    metodoPago: MetodoPago;
    momentoPago: MomentoPago;
    items: OrderItemPayload[];
  }) =>
    apiRequest<PedidoOperativo>('/orders/public', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  trackPublic: (codigo: string, celular: string) =>
    apiRequest<PedidoSeguimientoPublico>(
      `/orders/public/track?codigo=${encodeURIComponent(codigo)}&celular=${encodeURIComponent(celular)}`,
    ),
  getCashierInbox: () =>
    apiRequest<{
      totalActivos: number;
      pendientesConfirmacion: PedidoOperativo[];
      enCocina: PedidoOperativo[];
      listosParaEntrega: PedidoOperativo[];
      porCobrarEnSalon: PedidoOperativo[];
    }>('/orders/cashier/inbox'),
  createCashier: (body: {
    origen: OrigenPedido;
    modalidad: ModalidadAtencion;
    clienteNombre?: string;
    clienteCelular?: string;
    direccion?: string;
    referencia?: string;
    mesa?: string;
    metodoPago: MetodoPago;
    momentoPago: MomentoPago;
    pagoConfirmadoInmediato?: boolean;
    referenciaYape?: string;
    confirmarInmediato?: boolean;
    items: OrderItemPayload[];
  }) =>
    apiRequest<PedidoOperativo>('/orders/cashier', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  getDetail: (id: string) => apiRequest<PedidoOperativo>(`/orders/${id}`),
  updateOrder: (
    id: string,
    body: {
      clienteNombre?: string;
      clienteCelular?: string | null;
      direccion?: string | null;
      referencia?: string | null;
      mesa?: string | null;
      notaModificacion?: string;
      items: OrderItemPayload[];
    },
  ) =>
    apiRequest<PedidoOperativo>(`/orders/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  confirm: (id: string) =>
    apiRequest<PedidoOperativo>(`/orders/${id}/confirm`, { method: 'POST' }),
  deliver: (id: string) =>
    apiRequest<PedidoOperativo>(`/orders/${id}/deliver`, { method: 'POST' }),
  cancel: (id: string, motivo: string) =>
    apiRequest<PedidoOperativo>(`/orders/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ motivo }),
    }),
  revertState: (id: string, motivo: string) =>
    apiRequest<PedidoOperativo>(`/orders/${id}/revert-state`, {
      method: 'POST',
      body: JSON.stringify({ motivo }),
    }),
  getKitchenQueue: () => apiRequest<PedidoOperativo[]>('/orders/kitchen/queue'),
  kitchenStart: (id: string) =>
    apiRequest<PedidoOperativo>(`/orders/${id}/kitchen/start`, { method: 'POST' }),
  kitchenReady: (id: string) =>
    apiRequest<PedidoOperativo>(`/orders/${id}/kitchen/ready`, { method: 'POST' }),
  getHistory: (params: Record<string, string | undefined>) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) qs.set(k, v);
    });
    return apiRequest<{
      items: PedidoOperativo[];
      total: number;
      page: number;
      limit: number;
    }>(`/orders/history?${qs.toString()}`);
  },
};

export const paymentsApi = {
  confirm: (orderId: string, referenciaYape?: string) =>
    apiRequest<PedidoOperativo>(`/payments/orders/${orderId}/confirm`, {
      method: 'POST',
      body: JSON.stringify(referenciaYape ? { referenciaYape } : {}),
    }),
  voidPending: (
    orderId: string,
    body: {
      motivo: string;
      nuevoMetodo?: MetodoPago;
      nuevoMomento?: MomentoPago;
    },
  ) =>
    apiRequest<PedidoOperativo>(`/payments/orders/${orderId}/void`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  refund: (orderId: string, motivo: string) =>
    apiRequest<PedidoOperativo>(`/payments/orders/${orderId}/refund`, {
      method: 'POST',
      body: JSON.stringify({ motivo }),
    }),
};

export const customersApi = {
  getHistory: (celular: string) =>
    apiRequest<{
      cliente: {
        id: string;
        celular: string;
        nombre: string;
        ultimaDireccion: string | null;
        ultimaReferencia: string | null;
        anonimizado: boolean;
      } | null;
      totalPedidos: number;
      pedidos: PedidoOperativo[];
    }>(`/customers/${encodeURIComponent(celular)}/history`),
  anonymize: (celular: string) =>
    apiRequest(`/customers/${encodeURIComponent(celular)}/anonymize`, {
      method: 'POST',
    }),
};

export const reportsApi = {
  getDashboard: (desde?: string, hasta?: string) => {
    const qs = new URLSearchParams();
    if (desde) qs.set('desde', desde);
    if (hasta) qs.set('hasta', hasta);
    const s = qs.toString();
    return apiRequest<DashboardMetrics>(`/reports/dashboard${s ? `?${s}` : ''}`);
  },
};

export const notificationsApi = {
  getRecent: (role?: RolUsuario) =>
    apiRequest<AlertaSse[]>(
      `/notifications/recent${role ? `?role=${role}` : ''}`,
    ),
  getWhatsAppLink: (orderId: string) =>
    apiRequest<{
      orderId: string;
      codigo: string;
      estado: string;
      url: string;
      mensaje: string;
      telefono: string;
    }>(`/notifications/whatsapp-link/${orderId}`),
};
