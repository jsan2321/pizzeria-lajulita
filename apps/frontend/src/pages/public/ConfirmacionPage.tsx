import React, { useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  Bike,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  MapPin,
  MessageCircle,
  Search,
  Store,
} from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { useToast } from '../../components/ui/ToastProvider';
import { useBusiness } from '../../context/BusinessContext';
import { PedidoOperativo } from '../../types/domain';
import {
  ESTADO_PAGO_LABEL,
  formatMoney,
  MODALIDAD_LABEL,
  MOMENTO_PAGO_LABEL,
} from '../../utils/format';

const LAST_ORDER_KEY = 'julita_last_order_v1';

export default function ConfirmacionPage() {
  const { codigo } = useParams<{ codigo: string }>();
  const location = useLocation();
  const { info } = useBusiness();
  const { toast } = useToast();
  const [copiedYape, setCopiedYape] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const order = useMemo<PedidoOperativo | undefined>(() => {
    const stateOrder = (location.state as { order?: PedidoOperativo } | null)?.order;
    if (stateOrder) return stateOrder;
    try {
      const raw = sessionStorage.getItem(LAST_ORDER_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PedidoOperativo;
        if (parsed.codigo === codigo) return parsed;
      }
    } catch {
      // ignore
    }
    return undefined;
  }, [location.state, codigo]);

  const settings = info?.settings;
  const yapeNumero = settings?.yapeNumero || '950 167 906';
  const yapeTitular = settings?.yapeTitular || 'Pizzería La Julita';
  const rawQr = settings?.yapeQrUrl || '/assets/yape-qr-julita.png';
  const yapeQrUrl =
    rawQr.startsWith('http') || rawQr.startsWith('/') ? rawQr : `/${rawQr}`;
  const whatsappClean = (settings?.whatsappNumero || '51950167906').replace(/\D/g, '');
  const mapsUrl =
    settings?.googleMapsUrl ||
    'https://maps.google.com/?q=Calle+Artemio+Molina+110+Chincha+Alta';

  const copyCode = async () => {
    if (!codigo) return;
    try {
      await navigator.clipboard.writeText(codigo);
      setCopiedCode(true);
      toast('Código copiado al portapapeles', 'success');
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignore
    }
  };

  const copyYape = async () => {
    try {
      await navigator.clipboard.writeText(yapeNumero.replace(/\s+/g, ''));
      setCopiedYape(true);
      toast('Número Yape copiado', 'success');
      setTimeout(() => setCopiedYape(false), 2000);
    } catch {
      // ignore
    }
  };

  const waUrl = `https://wa.me/${whatsappClean}?text=${encodeURIComponent(
    `¡Hola Pizzería La Julita! Envío la constancia de mi pedido *${codigo}*${
      order ? ` por *${formatMoney(order.total)}*` : ''
    }.`,
  )}`;

  const pago = order?.pagoActivo;
  const isAlreadyPaid = pago?.estado === 'CONFIRMADO';
  const isPayOnPickup = order?.modalidad === 'RECOJO' && pago?.momento === 'AL_RECOGER';
  const needsAdvanceYape = !isAlreadyPaid && !isPayOnPickup;

  const trackQuery = order?.clienteCelular
    ? `/seguimiento?codigo=${encodeURIComponent(codigo || '')}&celular=${encodeURIComponent(order.clienteCelular)}`
    : `/seguimiento?codigo=${encodeURIComponent(codigo || '')}`;

  return (
    <PublicLayout hideCartButton>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-8 pb-16 space-y-6">
        {/* HERO DE CONFIRMACIÓN */}
        <div className="surface-card overflow-hidden">
          <div className="wood-oven-hero text-white p-6 sm:p-8 text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl">
              ¡Pedido registrado!
            </h1>
            <p className="text-xs sm:text-sm text-white/80">
              Guarda tu código único para consultar el avance en tiempo real:
            </p>
            <div className="flex items-center justify-center gap-2 pt-1">
              <span className="px-5 py-2.5 rounded-2xl bg-white text-[#C81E1E] font-display font-extrabold text-2xl tabular-nums shadow-md">
                {codigo}
              </span>
              <button
                type="button"
                onClick={copyCode}
                aria-label="Copiar código"
                className="touch-target px-3.5 rounded-2xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold inline-flex items-center gap-1.5 transition"
              >
                {copiedCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copiedCode ? 'Copiado' : 'Copiar'}
              </button>
            </div>
          </div>

          {order && (
            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--julita-border)] bg-[#FAF7F2]">
              <div className="p-4 text-center">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6E6057]">
                  Modalidad
                </p>
                <p className="font-display font-extrabold text-sm text-[#1C1613] mt-0.5">
                  {MODALIDAD_LABEL[order.modalidad]}
                </p>
              </div>
              <div className="p-4 text-center">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6E6057]">
                  Estado de pago
                </p>
                <p className="font-display font-extrabold text-sm text-[#1C1613] mt-0.5">
                  {pago ? `${ESTADO_PAGO_LABEL[pago.estado]} (${MOMENTO_PAGO_LABEL[pago.momento]})` : 'Por confirmar'}
                </p>
              </div>
              <div className="p-4 text-center">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6E6057]">
                  Total del pedido
                </p>
                <p className="font-display font-extrabold text-base text-[#C81E1E] tabular-nums mt-0.5">
                  {formatMoney(order.total)}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* CASO 1: YA CONFIRMADO */}
        {isAlreadyPaid && (
          <div className="surface-card p-6 space-y-3 border-l-4 border-l-emerald-600">
            <h2 className="font-display font-extrabold text-lg text-[#1C1613]">
              Pago confirmado — Tu pedido pasa a cocina
            </h2>
            <p className="text-sm text-[#6E6057]">
              Nuestro equipo ya validó tu pago. En aproximadamente{' '}
              <strong className="text-[#1C1613]">{settings?.tiempoEstimadoMin ?? 35} minutos</strong>{' '}
              estará listo desde nuestro horno a la leña.
            </p>
          </div>
        )}

        {/* CASO 2: PAGO AL RECOGER */}
        {isPayOnPickup && (
          <div className="surface-card p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Store className="w-5 h-5 text-[#C81E1E]" />
              <h2 className="font-display font-extrabold text-lg text-[#1C1613]">
                Pasos para recoger y pagar en local
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[var(--julita-border)] space-y-1">
                <span className="font-extrabold text-[#C81E1E]">1. Confirmación</span>
                <p className="text-[#6E6057]">
                  Caja revisa tu pedido e inicia la preparación en el horno.
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[var(--julita-border)] space-y-1">
                <span className="font-extrabold text-[#C81E1E]">2. Recojo</span>
                <p className="text-[#6E6057]">
                  Acércate a{' '}
                  <strong className="text-[#1C1613]">
                    {settings?.direccion || 'Calle Artemio Molina 110'}
                  </strong>{' '}
                  cuando figure Listo.
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[var(--julita-border)] space-y-1">
                <span className="font-extrabold text-[#C81E1E]">3. Pago en caja</span>
                <p className="text-[#6E6057]">
                  Abona en {pago?.metodo === 'EFECTIVO' ? 'Efectivo' : 'Yape'} al momento de retirar.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <a
                href={mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="touch-target px-4 rounded-xl btn-charcoal text-xs inline-flex items-center gap-2"
              >
                <MapPin className="w-4 h-4 text-[#F5B700]" /> Ver local en Google Maps
              </a>
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="touch-target px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center gap-2 transition"
              >
                <MessageCircle className="w-4 h-4" /> Consultar por WhatsApp
              </a>
            </div>
          </div>
        )}

        {/* CASO 3: YAPE ANTICIPADO */}
        {needsAdvanceYape && (
          <div className="surface-card border-[#742384]/25 p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#742384]">
                  Pago anticipado vía Yape
                </span>
                <h2 className="font-display font-extrabold text-lg text-[#1C1613]">
                  Escanea o yapea para pasar a preparación
                </h2>
              </div>
              <Clock className="w-5 h-5 text-[#742384] shrink-0" />
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-5 bg-[#FAF7F2] rounded-2xl p-4 border border-[var(--julita-border)]">
              <img
                src={yapeQrUrl}
                alt="QR Yape La Julita"
                className="w-40 h-40 object-contain rounded-xl bg-white p-2 border border-[var(--julita-border)] shrink-0"
              />
              <div className="space-y-2.5 text-center sm:text-left flex-1">
                <p className="text-xs text-[#6E6057] font-semibold">
                  Titular: <strong className="text-[#1C1613]">{yapeTitular}</strong>
                </p>
                <p className="font-display font-extrabold text-2xl text-[#742384] tabular-nums">
                  {yapeNumero}
                </p>
                <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                  <button
                    type="button"
                    onClick={copyYape}
                    className="touch-target px-3.5 rounded-xl btn-yape text-xs inline-flex items-center gap-1.5"
                  >
                    {copiedYape ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copiedYape ? 'Número copiado' : 'Copiar número'}
                  </button>
                  <a
                    href={yapeQrUrl}
                    download="yape-qr-pizzeria-lajulita.png"
                    className="touch-target px-3.5 rounded-xl bg-white border border-[var(--julita-border)] text-[#1C1613] hover:bg-[#F3ECE2] text-xs font-bold inline-flex items-center gap-1.5 transition"
                  >
                    <Download className="w-4 h-4" /> Descargar QR
                  </a>
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="touch-target px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
                  >
                    <MessageCircle className="w-4 h-4" /> Enviar constancia
                  </a>
                </div>
              </div>
            </div>

            {order?.modalidad === 'RECOJO' && (
              <div className="rounded-xl bg-[#FAF7F2] border border-[var(--julita-border)] p-3 text-xs text-[#231B17] flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-start gap-2">
                  <Store className="w-4 h-4 text-[#C81E1E] shrink-0 mt-0.5" />
                  <span>
                    <strong>Recojo en local:</strong> Una vez validado tu Yape, podrás recogerlo en{' '}
                    <strong>{settings?.direccion || 'Calle Artemio Molina 110'}</strong> cuando figure Listo.
                  </span>
                </div>
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#C81E1E] font-bold inline-flex items-center gap-1 hover:underline"
                >
                  <MapPin className="w-3.5 h-3.5" /> Ver mapa
                </a>
              </div>
            )}

            {order?.modalidad === 'DELIVERY' && (
              <div className="rounded-xl bg-[#FEF3C7]/70 border border-[#D97706]/30 p-3 text-xs text-[#92400E] flex items-start gap-2">
                <Bike className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  <strong>Nota sobre delivery (Aló Tito):</strong> El yape cubre únicamente el monto de tus pizzas. El costo de envío (~{formatMoney(settings?.deliveryFee ?? 5)}) se paga directo al repartidor al recibir.
                </span>
              </div>
            )}
          </div>
        )}

        {/* ACCIONES FINALES */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            to={trackQuery}
            className="flex-1 touch-target rounded-2xl btn-julita text-sm inline-flex items-center justify-center gap-2 shadow-md"
          >
            <Search className="w-4 h-4" /> Seguir estado en vivo
          </Link>
          <Link
            to="/catalogo"
            className="touch-target px-6 rounded-2xl bg-white border border-[var(--julita-border)] hover:bg-[#F3ECE2] text-sm font-bold text-[#1C1613] inline-flex items-center justify-center transition"
          >
            Volver a la carta
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}
