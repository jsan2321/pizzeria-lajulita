import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { catalogApi } from '../api/endpoints';
import { BusinessInfo } from '../types/domain';
import { DAY_NAMES } from '../utils/format';

interface BusinessContextValue {
  info: BusinessInfo | null;
  loading: boolean;
  horarioHoy: string;
  refreshBusiness: () => Promise<void>;
}

const BusinessContext = createContext<BusinessContextValue | null>(null);

function getLimaDayOfWeek(): number {
  const weekday = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Lima',
    weekday: 'short',
  }).format(new Date());
  const map: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  return map[weekday] ?? 1;
}

export function BusinessProvider({ children }: { children: React.ReactNode }) {
  const [info, setInfo] = useState<BusinessInfo | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshBusiness = useCallback(async () => {
    try {
      const data = await catalogApi.getBusinessInfo();
      setInfo(data);
    } catch {
      // keep previous state if offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshBusiness();
  }, [refreshBusiness]);

  const day = getLimaDayOfWeek();
  const todaySched = info?.schedules.find((s) => s.diaSemana === day);
  const horarioHoy = todaySched
    ? todaySched.abierto
      ? `${DAY_NAMES[day]}: ${todaySched.horaInicio} – ${todaySched.horaFin}`
      : `${DAY_NAMES[day]}: Cerrado`
    : 'Horario: 17:00 – 23:30';

  return (
    <BusinessContext.Provider value={{ info, loading, horarioHoy, refreshBusiness }}>
      {children}
    </BusinessContext.Provider>
  );
}

export function useBusiness(): BusinessContextValue {
  const ctx = useContext(BusinessContext);
  if (!ctx) throw new Error('useBusiness must be used inside BusinessProvider');
  return ctx;
}
