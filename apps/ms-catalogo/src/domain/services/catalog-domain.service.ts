import { ModoApertura } from '@lajulita/shared-contracts';
import { BusinessScheduleEntity, ProductEntity } from '../entities/catalog.entities';

export function isBusinessOpenNow(
  schedules: BusinessScheduleEntity[],
  now: Date = new Date(),
  modoApertura?: ModoApertura,
): boolean {
  if (modoApertura === ModoApertura.ABIERTO) return true;
  if (modoApertura === ModoApertura.CERRADO) return false;
  const limaFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Lima',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = limaFormatter.formatToParts(now);
  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  const weekdayStr = parts.find((p) => p.type === 'weekday')?.value ?? 'Mon';
  const hourStr = parts.find((p) => p.type === 'hour')?.value ?? '00';
  const minuteStr = parts.find((p) => p.type === 'minute')?.value ?? '00';

  const dayOfWeek = weekdayMap[weekdayStr] ?? 1;
  const currentHHMM = `${hourStr.padStart(2, '0')}:${minuteStr.padStart(2, '0')}`;

  const todaySchedule = schedules.find((s) => s.diaSemana === dayOfWeek);
  if (!todaySchedule || !todaySchedule.abierto) {
    return false;
  }

  return currentHHMM >= todaySchedule.horaInicio && currentHHMM <= todaySchedule.horaFin;
}

export function computeMinPrice(product: ProductEntity): number {
  const availablePrices = product.presentations
    .filter((p) => p.disponible)
    .map((p) => p.precio);

  if (availablePrices.length > 0) {
    return Math.min(...availablePrices);
  }
  if (product.presentations.length > 0) {
    return Math.min(...product.presentations.map((p) => p.precio));
  }
  return 0;
}

export function normalizeTextForSearch(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}
