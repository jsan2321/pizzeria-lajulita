import React, { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Check, CheckCircle2, Copy, MessageCircle, Search } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { useBusiness } from '../../context/BusinessContext';
import { PedidoOperativo } from '../../types/domain';
import { formatMoney, MODALIDAD_LABEL } from '../../utils/format';

export default function ConfirmacionPage() {
  const { codigo } = useParams<{ codigo: string }>();
  const location = useLocation();
  const { info } = useBusiness();
  const [copied, setCopied] = useState(false);

  const order = (location.state as { order?: PedidoOperativo } | null)?.order;
  const yapeNumero = info?.settings?.yapeNumero || '950 167 906';
  const yapeTitular = info?.settings?.yapeTitular || 'Pizzería La Julita';
  const whatsappClean = (info?.settings?.whatsappNumero || '51950167906').replace(
    /\D/g,
    '',
  );

  const copyYape = async () => {
    try {
      await navigator.clipboard.writeText(yapeNumero.replace(/\s+/g, ''));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const waUrl = `https://wa.me/${whatsappClean}?text=${encodeURIComponent(
    `¡Hola Pizzería La Julita! Envío la constancia de mi pedido *${codigo}*${order ? ` por *${formatMoney(order.total)}*` : ''}.`,
  )}`;

  return (
    <PublicLayout hideCartButton>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-8 pb-16 space-y-6">
        <div className="bg-white rounded-3xl border border-[#E6DFD5] p-6 sm:p-8 text-center space-y-3 shadow-sm">
          <div className="w-14 h-14 rounded-full bg-[#DCFCE7] text-[#15803D] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1613]">
            ¡Pedido registrado!
          </h1>
          <p className="text-sm text-[#6E6057]">
            Tu código único de seguimiento es:
          </p>
          <div className="inline-block px-5 py-2.5 rounded-2xl bg-[#FAF7F2] border-2 border-[#C81E1E] font-display font-extrabold text-2xl text-[#C81E1E] tabular-nums">
            {codigo}
          </div>
          {order && (
            <p className="text-xs text-[#6E6057]">
              {MODALIDAD_LABEL[order.modalidad]} · Total:{' '}
              <strong className="text-[#1C1613] tabular-nums">
                {formatMoney(order.total)}
              </strong>
            </p>
          )}
        </div>

        {(!order || order.pagoActivo?.metodo === 'YAPE') && (
          <div className="bg-white rounded-3xl border-2 border-[#742384]/25 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#742384]">
                  Pago vía Yape
                </span>
                <h2 className="font-display font-extrabold text-lg text-[#1C1613]">
                  Escanea o yapea al número oficial
                </h2>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-5 bg-[#FAF7F2] rounded-2xl p-4 border border-[#E6DFD5]">
              <img
                src="/assets/yape-qr-julita.png"
                alt="QR Yape La Julita"
                className="w-40 h-40 object-contain rounded-xl bg-white p-2 border border-[#E6DFD5]"
              />
              <div className="space-y-2 text-center sm:text-left">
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
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'Número copiado' : 'Copiar número'}
                  </button>
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="touch-target px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-4 h-4" /> Enviar captura por WhatsApp
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-3 justify-center">
          <Link
            to={`/seguimiento?codigo=${encodeURIComponent(codigo ?? '')}`}
            className="touch-target px-6 rounded-2xl btn-charcoal text-sm inline-flex items-center gap-2"
          >
            <Search className="w-4 h-4 text-[#F5B700]" /> Seguir mi Pedido
          </Link>
          <Link
            to="/catalogo"
            className="touch-target px-5 rounded-2xl border border-[#E6DFD5] bg-white text-sm font-bold inline-flex items-center"
          >
            Volver a la Carta
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}
