import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Clock, RefreshCw, Search, XCircle } from 'lucide-react';
import { ordersApi } from '../../api/endpoints';
import { ApiError } from '../../api/httpClient';
import { PublicLayout } from '../../components/PublicLayout';
import { EstadoPedido, PedidoSeguimientoPublico } from '../../types/domain';
import {
  ESTADO_PAGO_LABEL,
  ESTADO_PEDIDO_LABEL,
  formatMoney,
  formatTimeLima,
  MODALIDAD_LABEL,
} from '../../utils/format';

const STEPS: EstadoPedido[] = [
  'PENDIENTE',
  'CONFIRMADO',
  'EN_PREPARACION',
  'LISTO',
  'ENTREGADO',
];

export default function SeguimientoPage() {
  const [searchParams] = useSearchParams();
  const [codigo, setCodigo] = useState(searchParams.get('codigo') ?? '');
  const [celular, setCelular] = useState('');
  const [result, setResult] = useState<PedidoSeguimientoPublico | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchTrack = useCallback(async (cod: string, cel: string, silent = false) => {
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const data = await ordersApi.trackPublic(cod.trim().toUpperCase(), cel.trim());
      setResult(data);
    } catch (err) {
      if (!silent) {
        setResult(null);
        setError(
          err instanceof ApiError
            ? err.message
            : 'No pudimos consultar tu pedido.',
        );
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!result) return;
    if (result.estado === 'ENTREGADO' || result.estado === 'CANCELADO') return;
    const timer = setInterval(() => {
      void fetchTrack(result.codigo, celular, true);
    }, 5000);
    return () => clearInterval(timer);
  }, [result, celular, fetchTrack]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void fetchTrack(codigo, celular);
  };

  const currentIdx = result ? STEPS.indexOf(result.estado) : -1;

  return (
    <PublicLayout>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-8 pb-16 space-y-6">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1613]">
            Seguimiento de Pedido
          </h1>
          <p className="text-sm text-[#6E6057] mt-1">
            Ingresa el código de tu pedido y el número celular con el que lo registraste.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl border border-[#E6DFD5] p-5 grid grid-cols-1 sm:grid-cols-12 gap-3"
        >
          <div className="sm:col-span-5">
            <label className="text-xs font-bold block mb-1">Código *</label>
            <input
              required
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.toUpperCase())}
              placeholder="JUL-1001"
              className="input-warm uppercase tabular-nums"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="text-xs font-bold block mb-1">Celular *</label>
            <input
              required
              maxLength={9}
              value={celular}
              onChange={(e) => setCelular(e.target.value.replace(/\D/g, ''))}
              placeholder="987654321"
              className="input-warm tabular-nums"
            />
          </div>
          <div className="sm:col-span-3 flex items-end">
            <button
              type="submit"
              disabled={loading}
              className="w-full touch-target rounded-xl btn-julita text-xs inline-flex items-center justify-center gap-1.5"
            >
              <Search className="w-4 h-4" />
              {loading ? 'Buscando...' : 'Consultar'}
            </button>
          </div>
        </form>

        {error && (
          <div className="rounded-2xl bg-[#FEE2E2] text-[#B91C1C] px-4 py-3 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="bg-white rounded-3xl border border-[#E6DFD5] p-6 space-y-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6DFD5] pb-4">
              <div>
                <span className="text-xs font-bold text-[#6E6057]">
                  {MODALIDAD_LABEL[result.modalidad]} · {result.clienteNombre}
                </span>
                <h2 className="font-display font-extrabold text-2xl text-[#1C1613] tabular-nums">
                  {result.codigo}
                </h2>
              </div>
              <div className="text-right">
                <span className="badge-status bg-[#FEF2F2] text-[#C81E1E]">
                  {ESTADO_PEDIDO_LABEL[result.estado]}
                </span>
                <p className="text-xs text-[#6E6057] mt-1 inline-flex items-center gap-1 ml-2">
                  <RefreshCw className="w-3 h-3" /> Actualización automática
                </p>
              </div>
            </div>

            {result.estado === 'CANCELADO' ? (
              <div className="rounded-2xl bg-[#FEE2E2] p-4 flex items-start gap-3 text-xs text-[#B91C1C]">
                <XCircle className="w-5 h-5 shrink-0" />
                <div>
                  <p className="font-bold">Pedido cancelado</p>
                  {result.motivoCancelacion && <p>{result.motivoCancelacion}</p>}
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {STEPS.map((st, idx) => {
                  const done = idx <= currentIdx;
                  return (
                    <div
                      key={st}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl border ${
                        done
                          ? 'bg-[#DCFCE7]/50 border-[#15803D]/30 text-[#15803D]'
                          : 'bg-[#FAF7F2] border-[#E6DFD5] text-[#6E6057]'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                      ) : (
                        <Clock className="w-4 h-4 shrink-0" />
                      )}
                      <span className="text-xs font-bold">
                        {ESTADO_PEDIDO_LABEL[st]}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="border-t border-[#E6DFD5] pt-4 space-y-2 text-xs">
              <p className="font-display font-bold text-sm text-[#1C1613]">
                Detalle del pedido
              </p>
              {result.items.map((item, idx) => (
                <div key={idx} className="flex justify-between">
                  <span>
                    {item.cantidad}x {item.nombre} ({item.presentacion})
                  </span>
                  <span className="font-bold tabular-nums">
                    {formatMoney(item.subtotal)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between pt-2 border-t border-[#E6DFD5] font-extrabold text-sm">
                <span>
                  Total ({result.pago ? ESTADO_PAGO_LABEL[result.pago.estado] : ''})
                </span>
                <span className="text-[#C81E1E] tabular-nums">
                  {formatMoney(result.total)}
                </span>
              </div>
              <p className="text-[11px] text-[#6E6057]">
                Registrado a las {formatTimeLima(result.creadoEn)}
              </p>
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
