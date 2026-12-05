import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  CreditCard,
  DollarSign,
  Eye,
  Layers,
  PieChart,
  ShoppingBag,
  TrendingUp,
  X,
  XCircle,
} from 'lucide-react';
import { ordersApi, reportsApi } from '../../api/endpoints';
import { StaffShell } from '../../components/StaffShell';
import { DashboardMetrics, PedidoOperativo } from '../../types/domain';
import {
  ESTADO_PAGO_LABEL,
  ESTADO_PEDIDO_LABEL,
  formatDateTimeLima,
  formatMoney,
  MODALIDAD_LABEL,
} from '../../utils/format';

function formatLimaDateOffset(daysOffset: number): string {
  const dt = new Date(Date.now() + daysOffset * 86400000);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(dt);
}

export default function AdminDashboardPage() {
  const today = formatLimaDateOffset(0);
  const [desde, setDesde] = useState(today);
  const [hasta, setHasta] = useState(today);
  const [activePreset, setActivePreset] = useState<'hoy' | '7d' | 'mes' | 'custom'>('hoy');
  const [data, setData] = useState<DashboardMetrics | null>(null);
  const [detailOrder, setDetailOrder] = useState<PedidoOperativo | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await reportsApi.getDashboard(desde, hasta);
      setData(res);
    } catch {
      // ignore
    }
  }, [desde, hasta]);

  useEffect(() => {
    void load();
  }, [load]);

  const applyPreset = (preset: 'hoy' | '7d' | 'mes') => {
    setActivePreset(preset);
    if (preset === 'hoy') {
      setDesde(today);
      setHasta(today);
    } else if (preset === '7d') {
      setDesde(formatLimaDateOffset(-6));
      setHasta(today);
    } else {
      const [y, m] = today.split('-');
      setDesde(`${y}-${m}-01`);
      setHasta(today);
    }
  };

  const inspectCancelOrder = async (id: string) => {
    try {
      const ord = await ordersApi.getDetail(id);
      setDetailOrder(ord);
    } catch {
      // ignore
    }
  };

  const maxDaily = Math.max(
    1,
    ...(data?.ventasPorDia.map((d) => d.total) ?? [1]),
  );
  const totalEstadoCount = Math.max(
    1,
    ...(data?.porEstado?.map((e) => e.cantidad) ?? [1]),
  );

  return (
    <StaffShell title="Administración — Dashboard Comercial">
      <div className="space-y-6">
        {/* CONTROLES DE RANGO */}
        <div className="surface-card p-4 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: 'hoy', label: 'Hoy' },
                { key: '7d', label: 'Últimos 7 días' },
                { key: 'mes', label: 'Este mes' },
              ] as const
            ).map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => applyPreset(p.key)}
                className={`touch-target px-4 rounded-xl text-xs font-bold transition ${
                  activePreset === p.key
                    ? 'bg-[#1C1613] text-white'
                    : 'bg-[#FAF7F2] border border-[var(--julita-border)] text-[#1C1613] hover:bg-[#F3ECE2]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="text-[11px] font-bold text-[#6E6057] block mb-1">
                Desde
              </label>
              <input
                type="date"
                value={desde}
                onChange={(e) => {
                  setDesde(e.target.value);
                  setActivePreset('custom');
                }}
                className="input-warm text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-[#6E6057] block mb-1">
                Hasta
              </label>
              <input
                type="date"
                value={hasta}
                onChange={(e) => {
                  setHasta(e.target.value);
                  setActivePreset('custom');
                }}
                className="input-warm text-xs"
              />
            </div>
            <button
              type="button"
              onClick={() => void load()}
              className="touch-target px-5 rounded-xl btn-julita text-xs font-bold"
            >
              Consultar
            </button>
          </div>
        </div>

        {/* 4 KPIS PRINCIPALES */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="surface-card p-5">
            <DollarSign className="w-5 h-5 text-[#15803D] mb-2" />
            <p className="text-xs font-bold text-[#6E6057]">Ventas Netas</p>
            <p className="font-display font-extrabold text-2xl text-[#15803D] tabular-nums mt-1">
              {formatMoney(data?.ventasNetas ?? 0)}
            </p>
          </div>
          <div className="surface-card p-5">
            <ShoppingBag className="w-5 h-5 text-[#C81E1E] mb-2" />
            <p className="text-xs font-bold text-[#6E6057]">Pedidos Concretados</p>
            <p className="font-display font-extrabold text-2xl text-[#1C1613] tabular-nums mt-1">
              {data?.totalPedidos ?? 0}
            </p>
          </div>
          <div className="surface-card p-5">
            <TrendingUp className="w-5 h-5 text-[#D97706] mb-2" />
            <p className="text-xs font-bold text-[#6E6057]">Ticket Promedio</p>
            <p className="font-display font-extrabold text-2xl text-[#1C1613] tabular-nums mt-1">
              {formatMoney(data?.ticketPromedio ?? 0)}
            </p>
          </div>
          <div className="surface-card p-5">
            <XCircle className="w-5 h-5 text-[#B91C1C] mb-2" />
            <p className="text-xs font-bold text-[#6E6057]">Cancelaciones / Devol.</p>
            <p className="font-display font-extrabold text-2xl text-[#B91C1C] tabular-nums mt-1">
              {data?.totalCancelados ?? 0} ({formatMoney(data?.devolucionesTotal ?? 0)})
            </p>
          </div>
        </div>

        {/* VENTAS POR DÍA + TOP 5 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="surface-card p-5 space-y-3">
            <h2 className="font-display font-extrabold text-base flex items-center gap-2 text-[#1C1613]">
              <BarChart3 className="w-4 h-4 text-[#C81E1E]" /> Ventas por día (Lima)
            </h2>
            {(data?.ventasPorDia ?? []).length === 0 ? (
              <p className="text-xs text-[#6E6057] py-4">
                Sin ventas confirmadas en el rango seleccionado.
              </p>
            ) : (
              <div className="space-y-2.5">
                {data?.ventasPorDia.map((d) => (
                  <div key={d.fecha} className="space-y-1 text-xs">
                    <div className="flex justify-between font-bold">
                      <span className="text-[#1C1613]">
                        {d.fecha}{' '}
                        <span className="text-[#6E6057] font-semibold">
                          ({d.pedidos} ped.)
                        </span>
                      </span>
                      <span className="tabular-nums text-[#C81E1E]">
                        {formatMoney(d.total)}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#FAF7F2] overflow-hidden border border-[var(--julita-border)]">
                      <div
                        className="h-full bg-[#C81E1E] rounded-full transition-all"
                        style={{ width: `${Math.max(4, Math.round((d.total / maxDaily) * 100))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="surface-card p-5 space-y-3">
            <h2 className="font-display font-extrabold text-base text-[#1C1613]">
              Top 5 Productos más vendidos
            </h2>
            {(data?.top5Productos ?? []).length === 0 ? (
              <p className="text-xs text-[#6E6057] py-4">Sin ventas registradas aún.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {data?.top5Productos.map((p, idx) => (
                  <div
                    key={p.productId}
                    className="flex items-center justify-between p-3 rounded-2xl bg-[#FAF7F2] border border-[var(--julita-border)]"
                  >
                    <span className="font-bold text-[#1C1613]">
                      <span className="inline-flex w-5 h-5 rounded-full bg-[#1C1613] text-[#F5B700] items-center justify-center text-[10px] mr-2 tabular-nums">
                        {idx + 1}
                      </span>
                      {p.nombre}{' '}
                      <span className="text-[#6E6057] font-semibold">
                        ({p.cantidadTotal} und.)
                      </span>
                    </span>
                    <span className="font-extrabold text-[#C81E1E] tabular-nums">
                      {formatMoney(p.ingresosTotal)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 3 DISTRIBUCIONES DETALLADAS */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="surface-card p-5 space-y-3">
            <h3 className="font-display font-extrabold text-sm flex items-center gap-2 text-[#1C1613]">
              <Layers className="w-4 h-4 text-[#B84A27]" /> Pedidos por Estado
            </h3>
            {(data?.porEstado ?? []).length === 0 ? (
              <p className="text-xs text-[#6E6057]">Sin movimientos.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {data?.porEstado?.map((item) => (
                  <div key={item.estado} className="space-y-1">
                    <div className="flex justify-between font-bold">
                      <span>{ESTADO_PEDIDO_LABEL[item.estado] || item.estado}</span>
                      <span className="tabular-nums">{item.cantidad}</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#FAF7F2] overflow-hidden">
                      <div
                        className="h-full bg-[#B84A27] rounded-full"
                        style={{
                          width: `${Math.round((item.cantidad / totalEstadoCount) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="surface-card p-5 space-y-3">
            <h3 className="font-display font-extrabold text-sm flex items-center gap-2 text-[#1C1613]">
              <PieChart className="w-4 h-4 text-[#C81E1E]" /> Ventas por Modalidad
            </h3>
            {(data?.porModalidad ?? []).length === 0 ? (
              <p className="text-xs text-[#6E6057]">Sin ventas por modalidad.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {data?.porModalidad?.map((m) => (
                  <div
                    key={m.modalidad}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAF7F2] border border-[var(--julita-border)]"
                  >
                    <div>
                      <p className="font-bold text-[#1C1613]">
                        {MODALIDAD_LABEL[m.modalidad] || m.modalidad}
                      </p>
                      <p className="text-[11px] text-[#6E6057]">{m.pedidos} pedidos</p>
                    </div>
                    <span className="font-extrabold text-[#C81E1E] tabular-nums">
                      {formatMoney(m.total)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="surface-card p-5 space-y-3">
            <h3 className="font-display font-extrabold text-sm flex items-center gap-2 text-[#742384]">
              <CreditCard className="w-4 h-4 text-[#742384]" /> Recaudación por Método
            </h3>
            {(data?.porMetodoPago ?? []).length === 0 ? (
              <p className="text-xs text-[#6E6057]">Sin cobros confirmados.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {data?.porMetodoPago?.map((mp) => (
                  <div
                    key={mp.metodo}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAF7F2] border border-[var(--julita-border)]"
                  >
                    <div>
                      <p className="font-bold text-[#1C1613]">{mp.metodo}</p>
                      <p className="text-[11px] text-[#6E6057]">{mp.pagos} cobros</p>
                    </div>
                    <span className="font-extrabold text-[#15803D] tabular-nums">
                      {formatMoney(mp.total)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* AUDITORÍA DE CANCELACIONES */}
        <div className="surface-card p-5 space-y-3">
          <h2 className="font-display font-extrabold text-base text-[#B91C1C]">
            Auditoría de Cancelaciones
          </h2>
          {(data?.cancelaciones ?? []).length === 0 ? (
            <p className="text-xs text-[#6E6057]">No hay cancelaciones en el rango.</p>
          ) : (
            <>
              <div className="md:hidden space-y-2.5 text-xs">
                {data?.cancelaciones.map((c) => (
                  <div
                    key={c.id}
                    className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[var(--julita-border)] space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold tabular-nums text-[#1C1613]">
                        {c.codigo}
                      </span>
                      <span className="font-extrabold tabular-nums text-[#B91C1C]">
                        {formatMoney(c.total)}
                      </span>
                    </div>
                    <p className="text-[#6E6057]">
                      {c.canceladoPorNombre ?? '—'} · {formatDateTimeLima(c.canceladoEn)}
                    </p>
                    <p className="font-semibold text-[#1C1613]">
                      Motivo: {c.motivoCancelacion ?? '—'}
                    </p>
                    <button
                      type="button"
                      onClick={() => void inspectCancelOrder(c.id)}
                      className="touch-target px-3 rounded-xl bg-white border border-[var(--julita-border)] font-bold inline-flex items-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5" /> Ver detalle
                    </button>
                  </div>
                ))}
              </div>
              <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[#6E6057] border-b border-[var(--julita-border)]">
                  <tr>
                    <th className="p-2.5">Código</th>
                    <th className="p-2.5">Responsable / Fecha</th>
                    <th className="p-2.5">Motivo</th>
                    <th className="p-2.5">Pago</th>
                    <th className="p-2.5">Total</th>
                    <th className="p-2.5">Detalle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--julita-border)]">
                  {data?.cancelaciones.map((c) => (
                    <tr key={c.id} className="hover:bg-[#FAF7F2]/60">
                      <td className="p-2.5 font-extrabold tabular-nums">{c.codigo}</td>
                      <td className="p-2.5">
                        {c.canceladoPorNombre ?? '—'} · {formatDateTimeLima(c.canceladoEn)}
                      </td>
                      <td className="p-2.5">{c.motivoCancelacion ?? '—'}</td>
                      <td className="p-2.5">
                        {c.estadoPago ? ESTADO_PAGO_LABEL[c.estadoPago] : '—'}
                      </td>
                      <td className="p-2.5 font-extrabold tabular-nums">
                        {formatMoney(c.total)}
                      </td>
                      <td className="p-2.5">
                        <button
                          type="button"
                          onClick={() => void inspectCancelOrder(c.id)}
                          className="px-2.5 py-1 rounded-lg bg-white border border-[var(--julita-border)] font-bold inline-flex items-center gap-1 hover:bg-[#FAF7F2]"
                        >
                          <Eye className="w-3.5 h-3.5" /> Ver
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </div>
      </div>

      {detailOrder && (
        <div className="sheet-backdrop" onClick={() => setDetailOrder(null)}>
          <div className="sheet-panel p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[var(--julita-border)] pb-3">
              <h3 className="font-display font-extrabold text-lg tabular-nums">
                Pedido Cancelado — {detailOrder.codigo}
              </h3>
              <button type="button" onClick={() => setDetailOrder(null)}>
                <X className="w-5 h-5 text-[#6E6057]" />
              </button>
            </div>
            <div className="text-xs space-y-2">
              <p>
                <strong>Cliente:</strong> {detailOrder.clienteNombre}
              </p>
              <p>
                <strong>Motivo:</strong> {detailOrder.motivoCancelacion || '—'}
              </p>
              <div className="bg-[#FAF7F2] rounded-xl p-3 space-y-1">
                {detailOrder.items.map((it, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span>
                      {it.cantidad}x {it.nombreSnapshot} ({it.presentacionSnapshot})
                    </span>
                    <span className="font-bold tabular-nums">{formatMoney(it.subtotal)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </StaffShell>
  );
}
