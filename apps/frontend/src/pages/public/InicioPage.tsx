import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Flame,
  MapPin,
  MessageCircle,
  Pizza,
  Search,
  Sparkles,
} from 'lucide-react';
import { catalogApi } from '../../api/endpoints';
import { ProductCustomSheet } from '../../components/ProductCustomSheet';
import { PublicLayout } from '../../components/PublicLayout';
import { useBusiness } from '../../context/BusinessContext';
import { useCart } from '../../context/CartContext';
import { Product } from '../../types/domain';
import { DAY_NAMES, formatMoney } from '../../utils/format';

export default function InicioPage() {
  const { info, horarioHoy } = useBusiness();
  const { addItem } = useCart();
  const [featured, setFeatured] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  useEffect(() => {
    void catalogApi
      .getProducts({ destacado: true })
      .then((list) => setFeatured(list.slice(0, 6)))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const whatsappClean = (info?.settings?.whatsappNumero || '51950167906').replace(
    /\D/g,
    '',
  );

  return (
    <PublicLayout>
      <section className="wood-oven-hero text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F5B700]/15 text-[#F5B700] border border-[#F5B700]/30 text-xs font-extrabold uppercase tracking-wide">
              <Flame className="w-3.5 h-3.5" /> Horno artesanal a la leña • Chincha Alta
            </span>
            <h1 className="font-display font-extrabold text-3xl sm:text-5xl leading-tight">
              El sabor auténtico de{' '}
              <span className="text-[#F5B700]">Pizzería La Julita</span> directo a tu mesa
            </h1>
            <p className="text-sm sm:text-base text-white/80 max-w-xl leading-relaxed">
              Masa artesanal horneada a la leña, ingredientes seleccionados y atención rápida por recojo en local o delivery en Chincha Alta.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/catalogo"
                className="touch-target px-6 py-3 rounded-2xl btn-julita inline-flex items-center gap-2 text-sm shadow-lg"
              >
                <Pizza className="w-4 h-4" /> Ver Carta y Pedir
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/seguimiento"
                className="touch-target px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold inline-flex items-center gap-2 text-sm border border-white/20 transition"
              >
                <Search className="w-4 h-4" /> Seguir mi Pedido
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-3xl p-6 space-y-4">
              <div className="flex items-center gap-3">
                <span className="logo-badge h-14 w-20">
                  <img src="/assets/logo-julita.jpg" alt="La Julita" className="max-h-full" />
                </span>
                <div>
                  <p className="font-display font-extrabold text-lg">
                    {info?.abiertoAhora ? '¡Estamos atendiendo!' : 'Fuera de horario'}
                  </p>
                  <p className="text-xs text-[#F5B700] font-semibold">{horarioHoy}</p>
                </div>
              </div>
              <div className="text-xs text-white/80 space-y-2 border-t border-white/10 pt-3">
                <p className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#F5B700] shrink-0" />
                  {info?.settings?.direccion || 'Calle Artemio Molina 110, Chincha Alta'}
                </p>
                <p className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#F5B700] shrink-0" />
                  Tiempo estimado de horno: {info?.settings?.tiempoEstimadoMin ?? 35} min
                </p>
              </div>
              <a
                href={`https://wa.me/${whatsappClean}`}
                target="_blank"
                rel="noreferrer"
                className="w-full touch-target rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs inline-flex items-center justify-center gap-2 transition"
              >
                <MessageCircle className="w-4 h-4" /> Escribir por WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#B84A27]">
              <Sparkles className="w-3.5 h-3.5" /> Favoritas del horno
            </span>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1613] mt-1">
              Especialidades La Julita
            </h2>
          </div>
          <Link
            to="/catalogo"
            className="text-sm font-bold text-[#C81E1E] hover:underline inline-flex items-center gap-1"
          >
            Toda la carta <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-48 rounded-3xl bg-[#F3ECE2] animate-pulse border border-[#E6DFD5]"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {featured.map((prod) => (
              <div
                key={prod.id}
                className="bg-white rounded-3xl border border-[#E6DFD5] p-5 flex flex-col justify-between shadow-sm hover:shadow-md transition"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display font-extrabold text-lg text-[#1C1613]">
                      {prod.nombre}
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#FEF2F2] text-[#C81E1E] text-xs font-extrabold tabular-nums shrink-0">
                      Desde {formatMoney(prod.precioDesde ?? 0)}
                    </span>
                  </div>
                  <p className="text-xs text-[#6E6057] mt-2 line-clamp-2">
                    {prod.descripcion}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedProduct(prod)}
                  className="mt-4 w-full touch-target rounded-xl btn-julita text-xs font-bold"
                >
                  Elegir tamaño y pedir
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section id="ubicacion" className="max-w-7xl mx-auto px-4 sm:px-6 pt-14">
        <div className="bg-white rounded-3xl border border-[#E6DFD5] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            <h2 className="font-display font-extrabold text-2xl text-[#1C1613]">
              Encuéntranos en Chincha Alta
            </h2>
            <p className="text-sm text-[#6E6057]">
              {info?.settings?.direccion || 'Calle Artemio Molina 110, Chincha Alta 11701, Perú'}
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href="https://maps.google.com/?q=Calle+Artemio+Molina+110+Chincha+Alta"
                target="_blank"
                rel="noreferrer"
                className="touch-target px-4 rounded-xl btn-charcoal text-xs inline-flex items-center gap-2"
              >
                <MapPin className="w-4 h-4 text-[#F5B700]" /> Abrir en Google Maps
              </a>
              <a
                href={`https://wa.me/${whatsappClean}`}
                target="_blank"
                rel="noreferrer"
                className="touch-target px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs inline-flex items-center gap-2"
              >
                <MessageCircle className="w-4 h-4" /> {info?.settings?.telefono || '+51 950 167 906'}
              </a>
            </div>
          </div>

          <div className="bg-[#FAF7F2] rounded-2xl border border-[#E6DFD5] p-4">
            <h3 className="font-display font-bold text-sm text-[#1C1613] mb-3">
              Horarios de atención
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {(info?.schedules ?? []).map((s) => (
                <div
                  key={s.diaSemana}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-white border border-[#E6DFD5]"
                >
                  <span className="font-bold text-[#1C1613]">
                    {DAY_NAMES[s.diaSemana]}
                  </span>
                  <span className="tabular-nums text-[#6E6057] font-semibold">
                    {s.abierto ? `${s.horaInicio} – ${s.horaFin}` : 'Cerrado'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <ProductCustomSheet
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onConfirm={(sel) => {
          addItem(sel);
          setSelectedProduct(null);
        }}
      />
    </PublicLayout>
  );
}
