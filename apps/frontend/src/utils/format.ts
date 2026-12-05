import { EstadoPago, EstadoPedido, ModalidadAtencion, MomentoPago } from '../types/domain';

export function formatMoney(value: number): string {
  return `S/ ${Number(value || 0).toFixed(2)}`;
}

export function formatTimeLima(iso?: string | null): string {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('es-PE', {
      timeZone: 'America/Lima',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '—';
  }
}

export function formatDateTimeLima(iso?: string | null): string {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('es-PE', {
      timeZone: 'America/Lima',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '—';
  }
}

export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function isValidWhatsappContact(raw: string): boolean {
  const clean = raw.replace(/\s+/g, '').trim();
  if (/^9\d{8}$/.test(clean)) return true;
  const sinArroba = clean.replace(/^@+/, '');
  return /[a-zA-Z]/.test(sinArroba) && /^@?[a-zA-Z0-9._]{3,35}$/.test(clean);
}

export function normalizeWhatsappContact(raw: string): string {
  const clean = raw.replace(/\s+/g, '').trim();
  if (/^9\d{8}$/.test(clean)) return clean;
  return `@${clean.replace(/^@+/, '').toLowerCase()}`;
}

export const DAY_NAMES = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
];

export const ESTADO_PEDIDO_LABEL: Record<EstadoPedido, string> = {
  PENDIENTE: 'Pendiente',
  CONFIRMADO: 'Confirmado',
  EN_PREPARACION: 'En preparación',
  LISTO: 'Listo',
  ENTREGADO: 'Entregado',
  CANCELADO: 'Cancelado',
};

export const ESTADO_PAGO_LABEL: Record<EstadoPago, string> = {
  PENDIENTE: 'Por confirmar',
  CONFIRMADO: 'Pagado',
  ANULADO: 'Anulado',
  DEVUELTO: 'Devuelto',
};

export const MODALIDAD_LABEL: Record<ModalidadAtencion, string> = {
  RECOJO: 'Recojo en local',
  DELIVERY: 'Delivery',
  EN_LOCAL: 'En salón',
};

export const MOMENTO_PAGO_LABEL: Record<MomentoPago, string> = {
  ANTICIPADO: 'Anticipado',
  AL_RECOGER: 'Al recoger',
  AL_FINALIZAR_CONSUMO: 'Al finalizar consumo',
};

export function playAlertBeep(): void {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.setValueAtTime(1046, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // Ignore browser autoplay restrictions
  }
}
