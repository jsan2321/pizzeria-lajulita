import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { notificationsApi } from '../api/endpoints';
import { API_BASE_URL } from '../api/httpClient';
import { AlertaSse } from '../types/domain';
import { playAlertBeep } from '../utils/format';
import { useAuth } from './AuthContext';

interface AlertsContextValue {
  alerts: AlertaSse[];
  soundEnabled: boolean;
  setSoundEnabled: (v: boolean) => void;
  lastAlertAt: number;
  clearAlerts: () => void;
}

const AlertsContext = createContext<AlertsContextValue | null>(null);

export function AlertsProvider({ children }: { children: React.ReactNode }) {
  const { accessToken, user } = useAuth();
  const [alerts, setAlerts] = useState<AlertaSse[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const [lastAlertAt, setLastAlertAt] = useState(0);

  useEffect(() => {
    if (!accessToken || !user) {
      setAlerts([]);
      return;
    }

    let cancelled = false;
    void notificationsApi
      .getRecent(user.rol)
      .then((recent) => {
        if (!cancelled) setAlerts(recent);
      })
      .catch(() => {});

    const url = `${API_BASE_URL}/notifications/stream?role=${encodeURIComponent(user.rol)}&token=${encodeURIComponent(accessToken)}`;
    const source = new EventSource(url);

    source.addEventListener('order-alert', (ev) => {
      try {
        const alerta = JSON.parse((ev as MessageEvent).data) as AlertaSse;
        setAlerts((prev) => [alerta, ...prev.slice(0, 19)]);
        setLastAlertAt(Date.now());
        if (soundEnabledRef.current) playAlertBeep();
      } catch {
        // ignore malformed sse frame
      }
    });

    return () => {
      cancelled = true;
      source.close();
    };
  }, [accessToken, user?.id, user?.rol]);

  const clearAlerts = useCallback(() => setAlerts([]), []);

  return (
    <AlertsContext.Provider
      value={{ alerts, soundEnabled, setSoundEnabled, lastAlertAt, clearAlerts }}
    >
      {children}
    </AlertsContext.Provider>
  );
}

export function useAlerts(): AlertsContextValue {
  const ctx = useContext(AlertsContext);
  if (!ctx) throw new Error('useAlerts must be used inside AlertsProvider');
  return ctx;
}
