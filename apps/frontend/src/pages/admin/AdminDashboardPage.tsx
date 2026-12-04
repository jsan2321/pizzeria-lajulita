import React, { useCallback, useEffect, useState } from 'react';
import { BarChart3, DollarSign, ShoppingBag, TrendingUp, XCircle } from 'lucide-react';
import { reportsApi } from '../../api/endpoints';
import { StaffShell } from '../../components/StaffShell';
import { DashboardMetrics } from '../../types/domain';
import { ESTADO_PAGO_LABEL, formatDateTimeLima, formatMoney } from '../../utils/format';

function todayLima(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export default function AdminDashboardPage() {
  const today = todayLima();
  const [desde, setDesde] = useState(today);
  const [hasta, setHasta] = useState(today);
  const [data, setData] = useState<DashboardMetrics | null>(null);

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

  const maxDaily = Math.max(
    1,
    ...(data?.ventasPorDia.map((d) => d.total) ?? [1]),
  );

  return (
    <StaffShell title="Administración — Dashboard Comercial">
      <div className="space-y-6">
        <div className="bg-white rounded-3xl border border-[#E6DFD5] p-4 flex flex-wrap items-end gap-3">
          <div>
            <label className="text-xs font-bold block mb-1">Desde</label>
            <input
              type="date"
              value={desde}
              onChange={(e) => setDesde(e.target.value)}
              className="input-warm text-xs"
            />
          </div>
          <div>
            <label className="text-xs font-bold block mb-1">Hasta</label>
            <input
              type="date"
              value={hasta}
              onChange={(e) => setHasta(e.target.value)}
              className="input-warm text-xs"
            />
          </div>
          <button
            type="button"
            onClick={() => void load()}
            className="touch-target px-5 rounded-xl btn-julita text-xs"
          >
            Consultar Rango
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-3xl border border-[#E6DFD5] p-5">
            <DollarSign className="w-5 h-5 text-[#15803D] mb-2" />
            <p className="text-xs font-bold text-[#6E6057]">Ventas Netas</p>
            <p className="font-display font-extrabold text-2xl text-[#15803D] tabular-nums mt-1">
              {formatMoney(data?.ventasNetas ?? 0)}
            </p>
          </div>
          <div className="bg-white rounded-3xl border border-[#E6DFD5] p-5">
            <ShoppingBag className="w-5 h-5 text-[#C81E1E] mb-2" />
            <p className="text-xs font-bold text-[#6E6057]">Pedidos Concretados</p>
            <p className="font-display font-extrabold text-2xl text-[#1C1613] tabular-nums mt-1">
              {data?.totalPedidos ?? 0}
            </p>
          </div>
          <div className="bg-white rounded-3xl border border-[#E6DFD5] p-5">
            <TrendingUp className="w-5 h-5 text-[#D97706] mb-2" />
            <p className="text-xs font-bold text-[#6E6057]">Ticket Promedio</p>
            <p className="font-display font-extrabold text-2xl text-[#1C1613] tabular-nums mt-1">
              {formatMoney(data?.ticketPromedio ?? 0)}
            </p>
          </div>
          <div className="bg-white rounded-3xl border border-[#E6DFD5] p-5">
            <XCircle className="w-5 h-5 text-[#B91C1C] mb-2" />
            <p className="text-xs font-bold text-[#6E6057]">Cancelaciones / Devol.</p>
            <p className="font-display font-extrabold text-2xl text-[#B91C1C] tabular-nums mt-1">
              {data?.totalCancelados ?? 0} ({formatMoney(data?.devolucionesTotal ?? 0)})
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-3xl border border-[#E6DFD5] p-5 space-y-3">
            <h2 className="font-display font-bold text-base flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#C81E1E]" /> Ventas por día (Lima)
            </h2>
            {(data?.ventasPorDia ?? []).length === 0 ? (
              <p className="text-xs text-[#6E6057]">Sin ventas confirmadas en el rango.</p>
            ) : (
              <div className="space-y-2.5">
                {data?.ventasPorDia.map((d) => (
                  <div key={d.fecha} className="space-y-1 text-xs">
                    <div className="flex justify-between font-bold">
                      <span>{d.fecha} ({d.pedidos} ped.)</span>
                      <span className="tabular-nums">{formatMoney(d.total)}</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#FAF7F2] overflow-hidden">
                      <div
                        className="h-full bg-[#C81E1E] rounded-full"
                        style={{ width: `${Math.round((d.total / maxDaily) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-3xl border border-[#E6DFD5] p-5 space-y-3">
            <h2 className="font-display font-bold text-base">Top 5 Productos</h2>
            {(data?.top5Productos ?? []).length === 0 ? (
              <p className="text-xs text-[#6E6057]">Sin datos aún.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {data?.top5Productos.map((p, idx) => (
                  <div
                    key={p.productId}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAF7F2]"
                  >
                    <span className="font-bold">
                      #{idx + 1} {p.nombre} ({p.cantidadTotal} und.)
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

        <div className="bg-white rounded-3xl border border-[#E6DFD5] p-5 space-y-3">
          <h2 className="font-display font-bold text-base text-[#B91C1C]">
            Auditoría de Cancelaciones
          </h2>
          {(data?.cancelaciones ?? []).length === 0 ? (
            <p className="text-xs text-[#6E6057]">No hay cancelaciones en el rango.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[#6E6057] border-b border-[#E6DFD5]">
                  <tr>
                    <th className="p-2">Código</th>
                    <th className="p-2">Responsable</th>
                    <th className="p-2">Motivo</th>
                    <th className="p-2">Pago</th>
                    <th className="p-2">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6DFD5]">
                  {data?.cancelaciones.map((c) => (
                    <tr key={c.id}>
                      <td className="p-2 font-bold tabular-nums">{c.codigo}</td>
                      <td className="p-2">
                        {c.canceladoPorNombre ?? '—'} · {formatDateTimeLima(c.canceladoEn)}
                      </td>
                      <td className="p-2">{c.motivoCancelacion ?? '—'}</td>
                      <td className="p-2">
                        {c.estadoPago ? ESTADO_PAGO_LABEL[c.estadoPago] : '—'}
                      </td>
                      <td className="p-2 font-bold tabular-nums">{formatMoney(c.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </StaffShell>
  );
}
