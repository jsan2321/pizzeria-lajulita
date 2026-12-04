import React, { useCallback, useEffect, useState } from 'react';
import { RotateCcw, Search, Undo2, X } from 'lucide-react';
import { ordersApi, paymentsApi } from '../../api/endpoints';
import { ApiError } from '../../api/httpClient';
import { StaffShell } from '../../components/StaffShell';
import { useAuth } from '../../context/AuthContext';
import { PedidoOperativo } from '../../types/domain';
import {
  ESTADO_PAGO_LABEL,
  ESTADO_PEDIDO_LABEL,
  formatDateTimeLima,
  formatMoney,
  MODALIDAD_LABEL,
} from '../../utils/format';

export default function HistorialPedidosPage() {
  const { user } = useAuth();
  const [codigo, setCodigo] = useState('');
  const [celular, setCelular] = useState('');
  const [estado, setEstado] = useState('');
  const [items, setItems] = useState<PedidoOperativo[]>([]);
  const [selected, setSelected] = useState<PedidoOperativo | null>(null);
  const [motivoModal, setMotivoModal] = useState<{
    type: 'refund' | 'revert';
    order: PedidoOperativo;
  } | null>(null);
  const [motivo, setMotivo] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    try {
      const res = await ordersApi.getHistory({
        codigo: codigo || undefined,
        celular: celular || undefined,
        estado: estado || undefined,
        limit: '40',
      });
      setItems(res.items);
    } catch {
      // ignore
    }
  }, [codigo, celular, estado]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const openDetail = async (id: string) => {
    try {
      const detail = await ordersApi.getDetail(id);
      setSelected(detail);
    } catch {
      // ignore
    }
  };

  const handleAction = async () => {
    if (!motivoModal || !motivo.trim()) return;
    try {
      if (motivoModal.type === 'refund') {
        await paymentsApi.refund(motivoModal.order.id, motivo.trim());
        setMsg(`Devolución registrada en ${motivoModal.order.codigo}.`);
      } else {
        await ordersApi.revertState(motivoModal.order.id, motivo.trim());
        setMsg(`Estado revertido en ${motivoModal.order.codigo}.`);
      }
      setMotivoModal(null);
      setMotivo('');
      await loadHistory();
    } catch (err) {
      setMsg(err instanceof ApiError ? err.message : 'Error en operación.');
    }
  };

  return (
    <StaffShell title="Historial y Auditoría de Pedidos">
      <div className="space-y-4">
        <div className="bg-white rounded-3xl border border-[#E6DFD5] p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.toUpperCase())}
            placeholder="Código (JUL-1001)"
            className="input-warm text-xs"
          />
          <input
            value={celular}
            onChange={(e) => setCelular(e.target.value.replace(/\D/g, ''))}
            placeholder="Celular"
            className="input-warm text-xs"
          />
          <select
            value={estado}
            onChange={(e) => setEstado(e.target.value)}
            className="input-warm text-xs"
          >
            <option value="">Todos los estados</option>
            <option value="PENDIENTE">PENDIENTE</option>
            <option value="CONFIRMADO">CONFIRMADO</option>
            <option value="EN_PREPARACION">EN_PREPARACION</option>
            <option value="LISTO">LISTO</option>
            <option value="ENTREGADO">ENTREGADO</option>
            <option value="CANCELADO">CANCELADO</option>
          </select>
          <button
            type="button"
            onClick={() => void loadHistory()}
            className="touch-target rounded-xl btn-julita text-xs inline-flex items-center justify-center gap-1.5"
          >
            <Search className="w-4 h-4" /> Filtrar
          </button>
        </div>

        {msg && (
          <div className="rounded-xl bg-[#1C1613] text-white px-4 py-2.5 text-xs font-semibold">
            {msg}
          </div>
        )}

        <div className="bg-white rounded-3xl border border-[#E6DFD5] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF7F2] border-b border-[#E6DFD5] text-[#6E6057]">
                <tr>
                  <th className="p-3.5">Código</th>
                  <th className="p-3.5">Cliente</th>
                  <th className="p-3.5">Modalidad</th>
                  <th className="p-3.5">Estado</th>
                  <th className="p-3.5">Total</th>
                  <th className="p-3.5">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DFD5]">
                {items.map((o) => (
                  <tr key={o.id} className="hover:bg-[#FAF7F2]/60">
                    <td className="p-3.5 font-extrabold tabular-nums">{o.codigo}</td>
                    <td className="p-3.5">
                      <p className="font-bold">{o.clienteNombre}</p>
                      <p className="text-[11px] text-[#6E6057]">
                        {formatDateTimeLima(o.creadoEn)}
                      </p>
                    </td>
                    <td className="p-3.5">
                      {o.origen} · {MODALIDAD_LABEL[o.modalidad]}
                    </td>
                    <td className="p-3.5">
                      <span className="badge-status bg-[#F3ECE2] text-[#1C1613]">
                        {ESTADO_PEDIDO_LABEL[o.estado]}
                      </span>
                    </td>
                    <td className="p-3.5 font-extrabold text-[#C81E1E] tabular-nums">
                      {formatMoney(o.total)}
                    </td>
                    <td className="p-3.5 flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => void openDetail(o.id)}
                        className="px-2.5 py-1.5 rounded-lg border border-[#E6DFD5] font-bold"
                      >
                        Ver Auditoría
                      </button>
                      {o.estado === 'CANCELADO' &&
                        o.pagoActivo?.estado === 'CONFIRMADO' && (
                          <button
                            type="button"
                            onClick={() => {
                              setMotivoModal({ type: 'refund', order: o });
                              setMotivo('');
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-[#FEF3C7] text-[#B45309] font-bold inline-flex items-center gap-1"
                          >
                            <RotateCcw className="w-3.5 h-3.5" /> Devolver Pago
                          </button>
                        )}
                      {user?.rol === 'ADMIN' &&
                        o.estado !== 'PENDIENTE' &&
                        o.estado !== 'CANCELADO' && (
                          <button
                            type="button"
                            onClick={() => {
                              setMotivoModal({ type: 'revert', order: o });
                              setMotivo('');
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-[#FEE2E2] text-[#B91C1C] font-bold inline-flex items-center gap-1"
                          >
                            <Undo2 className="w-3.5 h-3.5" /> Revertir 1 paso
                          </button>
                        )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {selected && (
        <div className="drawer-backdrop" onClick={() => setSelected(null)}>
          <div className="drawer-panel p-5 space-y-4 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[#E6DFD5] pb-3">
              <h3 className="font-display font-extrabold text-lg">
                {selected.codigo} — Auditoría
              </h3>
              <button type="button" onClick={() => setSelected(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <p className="font-bold text-sm">Pagos</p>
              {(selected.pagos ?? []).map((p, i) => (
                <div key={i} className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E6DFD5]">
                  <p className="font-bold">
                    {p.metodo} · {ESTADO_PAGO_LABEL[p.estado]} · {formatMoney(p.monto)}
                  </p>
                  {p.referenciaYape && <p>Op. Yape: {p.referenciaYape}</p>}
                  {p.motivoAnulacion && <p>Anulado: {p.motivoAnulacion}</p>}
                  {p.motivoDevolucion && <p>Devuelto: {p.motivoDevolucion}</p>}
                </div>
              ))}
            </div>
            <div className="space-y-2 text-xs">
              <p className="font-bold text-sm">Bitácora inmutable</p>
              {(selected.auditoria ?? []).map((a, i) => (
                <div key={i} className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E6DFD5]">
                  <p className="font-bold">
                    {a.accion}{' '}
                    {a.estadoOrigen && a.estadoDestino
                      ? `(${a.estadoOrigen} → ${a.estadoDestino})`
                      : ''}
                  </p>
                  <p className="text-[#6E6057]">
                    {a.usuarioNombre} · {formatDateTimeLima(a.ocurridoEn)}
                  </p>
                  {a.detalle && <p className="mt-0.5">{a.detalle}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {motivoModal && (
        <div className="sheet-backdrop" onClick={() => setMotivoModal(null)}>
          <div className="sheet-panel p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display font-extrabold text-lg">
              {motivoModal.type === 'refund'
                ? `Registrar Devolución — ${motivoModal.order.codigo}`
                : `Revertir Estado — ${motivoModal.order.codigo}`}
            </h3>
            <input
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Motivo obligatorio"
              className="input-warm"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMotivoModal(null)}
                className="touch-target px-4 rounded-xl border border-[#E6DFD5] text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!motivo.trim()}
                onClick={() => void handleAction()}
                className="flex-1 touch-target rounded-xl btn-julita text-xs"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </StaffShell>
  );
}
