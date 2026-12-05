import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Flame,
  MessageCircle,
  RefreshCw,
  Search,
  XCircle,
} from 'lucide-react';
import { ordersApi } from '../../api/endpoints';
import { ApiError } from '../../api/httpClient';
import { PublicLayout } from '../../components/PublicLayout';
import { useBusiness } from '../../context/BusinessContext';
import { EstadoPedido, PedidoSeguimientoPublico } from '../../types/domain';
import {
  ESTADO_PAGO_LABEL,
  ESTADO_PEDIDO_LABEL,
  formatMoney,
  formatTimeLima,
  isValidWhatsappContact,
  MODALIDAD_LABEL,
} from '../../utils/format';

const STEPS: EstadoPedido[] = [
  'PENDIENTE',
  'CONFIRMADO',
  'EN_PREPARACION',
  'LISTO',
  'ENTREGADO',
];

function getStepTimestamp(order: PedidoSeguimientoPublico, step: EstadoPedido) {
  switch (step) {
    case 'PENDIENTE':
      return order.creadoEn;
    case 'CONFIRMADO':
      return order.confirmadoEn;
    case 'EN_PREPARACION':
      return order.enPreparacionEn;
    case 'LISTO':
      return order.listoEn;
    case 'ENTREGADO':
      return order.entregadoEn;
    default:
      return null;
  }
}

export default function SeguimientoPage() {
  const [searchParams] = useSearchParams();
  const { info } = useBusiness();

  const initialCode = searchParams.get('codigo') ?? '';
  const initialPhone = searchParams.get('celular') ?? '';

  const [codigo, setCodigo] = useState(initialCode);
  const [celular, setCelular] = useState(initialPhone);
  const [result, setResult] = useState<PedidoSeguimientoPublico | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchTrack = useCallback(async (cod: string, cel: string, silent = false) => {
    if (!cod.trim() || !cel.trim()) return;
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
            : 'No pudimos encontrar un pedido con esos datos.',
        );
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  // Auto-consulta si vienen ?codigo= y ?celular= en URL
  useEffect(() => {
    if (initialCode && isValidWhatsappContact(initialPhone)) {
      void fetchTrack(initialCode, initialPhone);
    }
  }, [initialCode, initialPhone, fetchTrack]);

  // Polling cada 5 segundos mientras el pedido esté activo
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
  const whatsappClean = (info?.settings?.whatsappNumero || '51950167906').replace(/\D/g, '');

  const bannerMessage = (res: PedidoSeguimientoPublico) => {
    if (res.estado === 'PENDIENTE') {
      return res.pago?.estado === 'PENDIENTE' && res.pago.momento === 'ANTICIPADO'
        ? 'Tu pedido espera verificación de Yape en caja para pasar al horno.'
        : 'Pedido recibido. Caja confirmará tu ticket en unos instantes.';
    }
    if (res.estado === 'CONFIRMADO') {
      return 'Pedido confirmado y en cola de cocina para entrar al horno de leña.';
    }
    if (res.estado === 'EN_PREPARACION') {
      return '¡Tus pizzas están siendo armadas y horneadas a la leña en este momento!';
    }
    if (res.estado === 'LISTO') {
      return res.modalidad === 'DELIVERY'
        ? '¡Pedido listo y empacado! Saliendo con el repartidor a tu dirección.'
        : '¡Pedido listo para recoger! Puedes acercarte al mostrador con tu código.';
    }
    if (res.estado === 'ENTREGADO') {
      return 'Pedido entregado. ¡Buen provecho y gracias por elegir La Julita!';
    }
    return '';
  };

  return (
    <PublicLayout>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-8 pb-16 space-y-6">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#B84A27]">
            Consulta en línea • Hora Perú
          </span>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1613] mt-0.5">
            Seguimiento de Pedido
          </h1>
          <p className="text-sm text-[#6E6057] mt-1">
            Ingresa el código de tu pedido (ej. JUL-1001) y tu celular o usuario de WhatsApp.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="surface-card p-5 grid grid-cols-1 sm:grid-cols-12 gap-3"
        >
          <div className="sm:col-span-5">
            <label className="text-xs font-bold block mb-1 text-[#1C1613]">Código *</label>
            <input
              required
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.toUpperCase())}
              placeholder="JUL-1001"
              className="input-warm uppercase tabular-nums"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="text-xs font-bold block mb-1 text-[#1C1613]">
              Celular o @usuario *
            </label>
            <input
              required
              maxLength={40}
              value={celular}
              onChange={(e) => setCelular(e.target.value.replace(/\s+/g, ''))}
              placeholder="987654321 o @usuario"
              className="input-warm"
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
          <div className="surface-card p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--julita-border)] pb-4">
              <div>
                <span className="text-xs font-bold text-[#6E6057]">
                  {MODALIDAD_LABEL[result.modalidad]} · {result.clienteNombre}
                </span>
                <h2 className="font-display font-extrabold text-2xl text-[#1C1613] tabular-nums">
                  {result.codigo}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <span className="badge-status bg-[#FEF2F2] text-[#C81E1E]">
                  {ESTADO_PEDIDO_LABEL[result.estado]}
                </span>
                <button
                  type="button"
                  onClick={() => void fetchTrack(result.codigo, celular)}
                  title="Actualizar ahora"
                  aria-label="Actualizar estado ahora"
                  className="touch-target w-10 h-10 rounded-xl bg-[#FAF7F2] border border-[var(--julita-border)] inline-flex items-center justify-center text-[#6E6057] hover:text-[#1C1613] transition"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {result.estado === 'CANCELADO' ? (
              <div className="rounded-2xl bg-[#FEE2E2] p-4 flex items-start gap-3 text-xs text-[#B91C1C]">
                <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Pedido cancelado</p>
                  {result.motivoCancelacion && (
                    <p className="mt-0.5">{result.motivoCancelacion}</p>
                  )}
                  {result.canceladoEn && (
                    <p className="text-[11px] opacity-80 mt-1">
                      Hora: {formatTimeLima(result.canceladoEn)}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <>
                <div className="rounded-2xl bg-[#FAF7F2] border border-[var(--julita-border)] px-4 py-3 text-xs font-semibold text-[#1C1613] flex items-center gap-2.5">
                  <Flame className="w-4 h-4 text-[#C81E1E] shrink-0" />
                  <span>{bannerMessage(result)}</span>
                </div>

                <div className="space-y-2.5">
                  {STEPS.map((st, idx) => {
                    const done = idx <= currentIdx;
                    const isCurrent = idx === currentIdx;
                    const ts = getStepTimestamp(result, st);
                    return (
                      <div
                        key={st}
                        className={`flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border transition ${
                          done
                            ? isCurrent
                              ? 'bg-[#DCFCE7] border-[#15803D]/40 text-[#15803D] shadow-xs'
                              : 'bg-[#DCFCE7]/45 border-[#15803D]/25 text-[#15803D]'
                            : 'bg-[#FAF7F2] border-[var(--julita-border)] text-[#6E6057]'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          {done ? (
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                          ) : (
                            <Clock className="w-4 h-4 shrink-0" />
                          )}
                          <span className="text-xs font-bold">
                            {ESTADO_PEDIDO_LABEL[st]}
                          </span>
                        </div>
                        {ts && (
                          <span className="text-[11px] font-bold tabular-nums opacity-85">
                            {formatTimeLima(ts)}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            <div className="border-t border-[var(--julita-border)] pt-4 space-y-2 text-xs">
              <p className="font-display font-bold text-sm text-[#1C1613]">
                Detalle del pedido
              </p>
              {result.items.map((item, idx) => (
                <div key={idx} className="flex justify-between gap-2">
                  <span>
                    {item.cantidad}x {item.nombre} ({item.presentacion})
                    {item.adicionales.length > 0 && (
                      <span className="text-[#15803D]">
                        {' '}
                        + {item.adicionales.map((a) => a.nombre).join(', ')}
                      </span>
                    )}
                  </span>
                  <span className="font-bold tabular-nums shrink-0">
                    {formatMoney(item.subtotal)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between pt-2.5 border-t border-[var(--julita-border)] font-extrabold text-sm">
                <span>
                  Total ({result.pago ? ESTADO_PAGO_LABEL[result.pago.estado] : ''})
                </span>
                <span className="text-[#C81E1E] tabular-nums">
                  {formatMoney(result.total)}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1 text-[11px] text-[#6E6057]">
                <span>Registrado: {formatTimeLima(result.creadoEn)}</span>
                <a
                  href={`https://wa.me/${whatsappClean}?text=${encodeURIComponent(
                    `Hola La Julita, consulto por mi pedido ${result.codigo}`,
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-emerald-700 font-bold inline-flex items-center gap-1 hover:underline"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> ¿Dudas? Escríbenos
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
