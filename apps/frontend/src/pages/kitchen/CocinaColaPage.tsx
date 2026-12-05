import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Flame,
  Monitor,
  RefreshCw,
} from 'lucide-react';
import { catalogApi, ordersApi } from '../../api/endpoints';
import { StaffShell } from '../../components/StaffShell';
import { useToast } from '../../components/ui/ToastProvider';
import { useAlerts } from '../../context/AlertsContext';
import { Category, EstadoPedido, PedidoOperativo } from '../../types/domain';
import { formatTimeLima, MODALIDAD_LABEL } from '../../utils/format';

type StageTab = 'ACTIVOS' | Extract<EstadoPedido, 'CONFIRMADO' | 'EN_PREPARACION' | 'LISTO'>;

function getElapsedMinutes(isoDate: string, nowMs: number) {
  const diff = Math.max(0, nowMs - new Date(isoDate).getTime());
  return Math.floor(diff / 60000);
}

function getSlaBadge(minutes: number) {
  if (minutes >= 20) {
    return {
      label: `${minutes}m`,
      className: 'bg-[#B91C1C] text-white border border-red-400/50 animate-pulse',
    };
  }
  if (minutes >= 10) {
    return {
      label: `${minutes}m`,
      className: 'bg-[#D97706] text-[#1C1613] border border-amber-300/60',
    };
  }
  return {
    label: `${minutes}m`,
    className: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40',
  };
}

export default function CocinaColaPage() {
  const { alerts, lastAlertAt, clearAlerts } = useAlerts();
  const { toast } = useToast();

  const [queue, setQueue] = useState<PedidoOperativo[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [stageTab, setStageTab] = useState<StageTab>('ACTIVOS');
  const [focusCategoryId, setFocusCategoryId] = useState<string>('ALL');
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  const loadQueue = useCallback(async () => {
    try {
      const data = await ordersApi.getKitchenQueue();
      setQueue(data);
    } catch {
      // ignore transient error
    }
  }, []);

  useEffect(() => {
    void loadQueue();
    void catalogApi.getCategories().then(setCategories).catch(() => {});
  }, [loadQueue]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue, lastAlertAt]);

  useEffect(() => {
    const queueTimer = setInterval(() => void loadQueue(), 8000);
    const clockTimer = setInterval(() => setNowMs(Date.now()), 15000);
    return () => {
      clearInterval(queueTimer);
      clearInterval(clockTimer);
    };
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
        toast('Pantalla bloqueada encendida para KDS', 'info');
      }
    } catch {
      setWakeLockActive(false);
    }
  };

  const cancelAlerts = useMemo(
    () =>
      alerts.filter(
        (a) =>
          a.titulo?.toUpperCase().includes('CANCEL') ||
          a.mensaje?.toLowerCase().includes('cancel'),
      ),
    [alerts],
  );

  const filteredQueue = useMemo(() => {
    return queue.filter((o) => {
      if (stageTab !== 'ACTIVOS' && o.estado !== stageTab) return false;
      if (
        focusCategoryId !== 'ALL' &&
        !o.items.some((it) => it.categoryId === focusCategoryId)
      ) {
        return false;
      }
      return true;
    });
  }, [queue, stageTab, focusCategoryId]);

  const countByStage = (st: StageTab) =>
    st === 'ACTIVOS'
      ? queue.length
      : queue.filter((o) => o.estado === st).length;

  const toggleItemChecked = (orderId: string, itemIdx: number) => {
    const key = `${orderId}-${itemIdx}`;
    setCheckedItems((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <StaffShell
      title="Cocina KDS — Cola FIFO"
      dark
      headerRight={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void toggleWakeLock()}
            className={`touch-target px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border ${
              wakeLockActive
                ? 'bg-[#15803D] border-[#15803D] text-white'
                : 'bg-[#241C18] border-[#3B2E27] text-white/85'
            }`}
          >
            <Monitor className="w-4 h-4" />
            <span>
              {wakeLockActive ? 'Pantalla ON' : 'Pantalla Activa'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => void loadQueue()}
            aria-label="Refrescar cola"
            className="touch-target px-3 rounded-xl bg-[#241C18] border border-[#3B2E27] text-xs font-bold text-white inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-4 h-4" />
            <span className="sm:hidden">Refrescar</span>
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* STRIP DE PEDIDOS CANCELADOS EN TIEMPO REAL */}
        {cancelAlerts.length > 0 && (
          <div className="rounded-2xl bg-[#7F1D1D] border border-red-400/50 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-white">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#F5B700] shrink-0" />
              <span className="font-bold">
                Cancelación reciente: {cancelAlerts[0].orderCodigo || ''} —{' '}
                {cancelAlerts[0].mensaje}
              </span>
            </div>
            <button
              type="button"
              onClick={clearAlerts}
              className="text-[11px] font-bold underline text-white/80 hover:text-white"
            >
              Ocultar avisos
            </button>
          </div>
        )}

        {/* BARRA DE ETAPAS + LEYENDA SLA + ENFOQUE DE CATEGORÍA */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#1D1613] border border-[#3B2E27] rounded-2xl p-3.5">
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {(
              [
                { key: 'ACTIVOS', label: 'Activos' },
                { key: 'CONFIRMADO', label: 'Por Iniciar' },
                { key: 'EN_PREPARACION', label: 'En Horno' },
                { key: 'LISTO', label: 'Listos' },
              ] as const
            ).map((st) => (
              <button
                key={st.key}
                type="button"
                onClick={() => setStageTab(st.key)}
                className={`touch-target shrink-0 px-3.5 rounded-xl text-xs font-extrabold transition ${
                  stageTab === st.key
                    ? 'bg-[#F5B700] text-[#1C1613]'
                    : 'bg-[#2A201B] text-white/75 hover:text-white'
                }`}
              >
                {st.label} ({countByStage(st.key)})
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-white/60" />
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                &lt;10m
              </span>
              <span className="px-2 py-0.5 rounded bg-[#D97706] text-[#1C1613] font-bold">
                10-20m
              </span>
              <span className="px-2 py-0.5 rounded bg-[#B91C1C] text-white font-bold">
                &gt;20m
              </span>
            </div>

            {categories.length > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="text-white/60 font-bold">Enfocar:</span>
                <select
                  value={focusCategoryId}
                  onChange={(e) => setFocusCategoryId(e.target.value)}
                  className="rounded-xl bg-[#2A201B] border border-[#3B2E27] text-white text-xs font-bold px-2.5 py-1.5"
                >
                  <option value="ALL">Todas las estaciones</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {focusCategoryId !== 'ALL' && (
          <div className="rounded-xl bg-[#F5B700]/15 border border-[#F5B700]/35 px-4 py-2 text-xs text-[#F5B700] font-bold">
            Vista enfocada activada — Los ítems fuera de la categoría seleccionada se atenúan visualmente.
          </div>
        )}

        {filteredQueue.length === 0 ? (
          <div className="rounded-3xl bg-[#241C18] border border-[#3B2E27] p-12 text-center text-sm text-white/70 font-semibold">
            No hay comandas en esta vista de cocina.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredQueue.map((order, idx) => {
              const minutes = getElapsedMinutes(order.confirmadoEn ?? order.creadoEn, nowMs);
              const sla = getSlaBadge(minutes);
              return (
                <div
                  key={order.id}
                  className={`rounded-3xl border p-5 flex flex-col justify-between space-y-4 transition ${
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
                        <p className="text-[11px] text-white/60">
                          {order.clienteNombre} · {formatTimeLima(order.confirmadoEn ?? order.creadoEn)}
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-xl text-xs font-extrabold tabular-nums ${sla.className}`}
                      >
                        {sla.label}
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

                    <div className="space-y-2">
                      {order.items.map((it, i) => {
                        const checked = Boolean(checkedItems[`${order.id}-${i}`]);
                        const dimmed =
                          focusCategoryId !== 'ALL' &&
                          it.categoryId !== focusCategoryId;
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() => toggleItemChecked(order.id, i)}
                            className={`w-full text-left rounded-2xl p-3 border transition space-y-1 ${
                              checked
                                ? 'bg-[#15803D]/20 border-emerald-500/40 opacity-65'
                                : 'bg-[#16110E] border-[#3B2E27]'
                            } ${dimmed ? 'opacity-40' : ''}`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p
                                className={`font-display font-extrabold text-sm text-white ${
                                  checked ? 'line-through' : ''
                                }`}
                              >
                                <span className="text-[#F5B700] tabular-nums">
                                  {it.cantidad}x
                                </span>{' '}
                                {it.nombreSnapshot} — {it.presentacionSnapshot}
                              </p>
                              <span
                                className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 text-[11px] font-bold ${
                                  checked
                                    ? 'bg-emerald-500 border-emerald-400 text-[#1C1613]'
                                    : 'border-white/30 text-transparent'
                                }`}
                              >
                                ✓
                              </span>
                            </div>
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
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    {order.estado === 'CONFIRMADO' && (
                      <button
                        type="button"
                        onClick={() =>
                          void ordersApi.kitchenStart(order.id).then(() => {
                            toast(`${order.codigo} al horno`, 'info');
                            void loadQueue();
                          })
                        }
                        className="w-full touch-target rounded-2xl bg-[#F5B700] hover:bg-[#D97706] text-[#1C1613] font-extrabold text-sm inline-flex items-center justify-center gap-2 transition"
                      >
                        <Flame className="w-4 h-4" /> Iniciar Preparación
                      </button>
                    )}
                    {order.estado === 'EN_PREPARACION' && (
                      <button
                        type="button"
                        onClick={() =>
                          void ordersApi.kitchenReady(order.id).then(() => {
                            toast(`${order.codigo} listo para entrega`, 'success');
                            void loadQueue();
                          })
                        }
                        className="w-full touch-target rounded-2xl bg-[#15803D] hover:bg-[#166534] text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 transition"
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
              );
            })}
          </div>
        )}
      </div>
    </StaffShell>
  );
}
