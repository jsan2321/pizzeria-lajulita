import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Flame, Monitor, RefreshCw } from 'lucide-react';
import { ordersApi } from '../../api/endpoints';
import { StaffShell } from '../../components/StaffShell';
import { useAlerts } from '../../context/AlertsContext';
import { PedidoOperativo } from '../../types/domain';
import { formatTimeLima, MODALIDAD_LABEL } from '../../utils/format';

export default function CocinaColaPage() {
  const { lastAlertAt } = useAlerts();
  const [queue, setQueue] = useState<PedidoOperativo[]>([]);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  const loadQueue = useCallback(async () => {
    try {
      const data = await ordersApi.getKitchenQueue();
      setQueue(data);
    } catch {
      // ignore transient errors
    }
  }, []);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue, lastAlertAt]);

  useEffect(() => {
    const timer = setInterval(() => void loadQueue(), 8000);
    return () => clearInterval(timer);
  }, [loadQueue]);

  useEffect(() => {
    return () => {
      void wakeLockRef.current?.release().catch(() => {});
    };
  }, []);

  const toggleWakeLock = async () => {
    if (wakeLockActive) {
      await wakeLockRef.current?.release().catch(() => {});
      wakeLockRef.current = null;
      setWakeLockActive(false);
      return;
    }
    try {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      };
      if (nav.wakeLock) {
        wakeLockRef.current = await nav.wakeLock.request('screen');
        setWakeLockActive(true);
      }
    } catch {
      setWakeLockActive(false);
    }
  };

  return (
    <StaffShell title="Cocina KDS — Cola FIFO" dark>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#F5B700] font-bold">
            Orden estricto FIFO (confirmados más antiguos primero) · {queue.length} activos
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void toggleWakeLock()}
              className={`touch-target px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border ${
                wakeLockActive
                  ? 'bg-[#15803D] border-[#15803D] text-white'
                  : 'bg-[#241C18] border-[#3B2E27] text-white/85'
              }`}
            >
              <Monitor className="w-4 h-4" />
              {wakeLockActive ? 'Pantalla Activa ON' : 'Mantener Pantalla Activa'}
            </button>
            <button
              type="button"
              onClick={() => void loadQueue()}
              className="touch-target px-3.5 rounded-xl bg-[#241C18] border border-[#3B2E27] text-xs font-bold text-white inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-4 h-4" /> Refrescar
            </button>
          </div>
        </div>

        {queue.length === 0 ? (
          <div className="rounded-3xl bg-[#241C18] border border-[#3B2E27] p-12 text-center text-sm text-white/70 font-semibold">
            No hay pedidos pendientes en cocina.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {queue.map((order, idx) => (
              <div
                key={order.id}
                className={`rounded-3xl border p-5 flex flex-col justify-between space-y-4 ${
                  order.estado === 'EN_PREPARACION'
                    ? 'bg-[#2B1E18] border-[#F5B700]'
                    : order.estado === 'LISTO'
                      ? 'bg-[#1B2B22] border-[#15803D]'
                      : 'bg-[#241C18] border-[#3B2E27]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-extrabold text-[#F5B700] uppercase">
                        #{idx + 1} · {MODALIDAD_LABEL[order.modalidad]}
                        {order.mesa ? ` (${order.mesa})` : ''}
                      </span>
                      <h2 className="font-display font-extrabold text-2xl text-white tabular-nums">
                        {order.codigo}
                      </h2>
                    </div>
                    <span className="text-xs font-bold text-white/75 tabular-nums">
                      {formatTimeLima(order.confirmadoEn ?? order.creadoEn)}
                    </span>
                  </div>

                  {order.modificadoParaCocina && (
                    <div className="rounded-xl bg-[#F5B700] text-[#1C1613] px-3 py-2 text-xs font-extrabold flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>
                        MODIFICADO: {order.notaModificacion || 'Revisar ítems'}
                      </span>
                    </div>
                  )}

                  <div className="space-y-2.5">
                    {order.items.map((it, i) => (
                      <div
                        key={i}
                        className="rounded-2xl bg-[#16110E] p-3 border border-[#3B2E27] space-y-1"
                      >
                        <p className="font-display font-extrabold text-sm text-white">
                          <span className="text-[#F5B700] tabular-nums">
                            {it.cantidad}x
                          </span>{' '}
                          {it.nombreSnapshot} — {it.presentacionSnapshot}
                        </p>
                        {it.ingredientesRemovidos.length > 0 && (
                          <p className="text-xs font-bold text-red-400">
                            SIN: {it.ingredientesRemovidos.join(', ')}
                          </p>
                        )}
                        {it.adicionalesSnapshot.length > 0 && (
                          <p className="text-xs font-bold text-emerald-400">
                            EXTRA: {it.adicionalesSnapshot.map((a) => a.nombre).join(', ')}
                          </p>
                        )}
                        {it.observaciones && (
                          <p className="text-xs italic text-[#F5B700]">
                            Nota: {it.observaciones}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  {order.estado === 'CONFIRMADO' && (
                    <button
                      type="button"
                      onClick={() =>
                        void ordersApi.kitchenStart(order.id).then(() => loadQueue())
                      }
                      className="w-full touch-target rounded-2xl bg-[#F5B700] hover:bg-[#D97706] text-[#1C1613] font-extrabold text-sm inline-flex items-center justify-center gap-2"
                    >
                      <Flame className="w-4 h-4" /> Iniciar Preparación
                    </button>
                  )}
                  {order.estado === 'EN_PREPARACION' && (
                    <button
                      type="button"
                      onClick={() =>
                        void ordersApi.kitchenReady(order.id).then(() => loadQueue())
                      }
                      className="w-full touch-target rounded-2xl bg-[#15803D] hover:bg-[#166534] text-white font-extrabold text-sm inline-flex items-center justify-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Marcar LISTO
                    </button>
                  )}
                  {order.estado === 'LISTO' && (
                    <div className="text-center text-xs font-extrabold text-emerald-400 py-2">
                      LISTO — Esperando entrega en Caja
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </StaffShell>
  );
}
