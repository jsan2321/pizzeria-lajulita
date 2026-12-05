import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Flame,
  MapPin,
  MessageCircle,
  Pizza,
  Search,
  Sparkles,
  Star,
} from 'lucide-react';
import { catalogApi } from '../../api/endpoints';
import { ProductCustomSheet } from '../../components/ProductCustomSheet';
import { PublicLayout } from '../../components/PublicLayout';
import { useToast } from '../../components/ui/ToastProvider';
import { useBusiness } from '../../context/BusinessContext';
import { useCart } from '../../context/CartContext';
import { Product } from '../../types/domain';
import { resolveProductImage } from '../../utils/catalogImages';
import { DAY_NAMES, formatMoney } from '../../utils/format';

const REVIEWS = [
  {
    id: 'r1',
    autor: 'Valeria Mendoza',
    zona: 'Chincha Alta • Recojo en local',
    texto:
      'La masa tiene ese toque crocante y ahumado de horno a la leña que no encuentras en otro lado. La Julita Especial llegó recién salida.',
    rating: 5,
    pedido: 'Pizza La Julita Familiar',
  },
  {
    id: 'r2',
    autor: 'Carlos Tasayco',
    zona: 'Sunampe • Delivery',
    texto:
      'Pedimos por la web con Yape y en menos de 35 minutos ya estaba en la puerta bien caliente. El seguimiento en tiempo real es súper práctico.',
    rating: 5,
    pedido: 'Pepperoni + Pan al Ajo',
  },
  {
    id: 'r3',
    autor: 'Lucía Huamán',
    zona: 'Pueblo Nuevo • Delivery',
    texto:
      'Me encanta poder quitar la cebolla o agregar extra mozzarella sin llamar tres veces. La presentación y el sabor siempre parejos.',
    rating: 5,
    pedido: 'Suprema + Gaseosa 1.5L',
  },
  {
    id: 'r4',
    autor: 'Diego Yataco',
    zona: 'Grocio Prado • Recojo',
    texto:
      'Excelente atención en el local de Artemio Molina. Todo limpio, rápido y las pizzas familiares realmente rinden para toda la familia.',
    rating: 5,
    pedido: 'Carnívora + Jamón y Tocino',
  },
];

const COLLAGE_PHOTOS = [
  {
    src: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80',
    alt: 'Pizza artesanal horneada a la leña con albahaca fresca',
    caption: 'Horneado directo a la piedra',
  },
  {
    src: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=700&q=80',
    alt: 'Queso mozzarella fundido sobre masa madre',
    caption: 'Mozzarella 100% fundida',
  },
  {
    src: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=700&q=80',
    alt: 'Pizza pepperoni crocante al horno',
    caption: 'Bordes dorados a la leña',
  },
  {
    src: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=700&q=80',
    alt: 'Combinación de ingredientes frescos en pizza artesanal',
    caption: 'Ingredientes del día',
  },
  {
    src: 'https://images.unsplash.com/photo-1590947132387-155cc02f3212?auto=format&fit=crop&w=700&q=80',
    alt: 'Pizza recién cortada lista para compartir',
    caption: 'Para compartir en mesa',
  },
];

export default function InicioPage() {
  const { info, horarioHoy } = useBusiness();
  const { addItem } = useCart();
  const { toast } = useToast();

  const [featured, setFeatured] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const reviewsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    void catalogApi
      .getProducts({ destacado: true })
      .then((list) => setFeatured(list.slice(0, 6)))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const settings = info?.settings;
  const whatsappClean = (settings?.whatsappNumero || '51950167906').replace(/\D/g, '');
  const mapsUrl =
    settings?.googleMapsUrl ||
    'https://maps.google.com/?q=Calle+Artemio+Molina+110+Chincha+Alta';
  const redes = settings?.redesSociales ?? {
    instagram: 'https://www.instagram.com/pizzerialajulita/',
    facebook: 'https://www.facebook.com/pizzerialajulita/?locale=es_LA',
    tiktok: 'https://www.tiktok.com/@la.julita.pizzas.chincha',
  };

  const heroProduct =
    featured.find((p) => p.nombre.toLowerCase().includes('julita')) ?? featured[0] ?? null;
  const todayJs = new Date().getDay();
  const todayIndex = todayJs === 0 ? 7 : todayJs;

  const scrollReviews = (dir: -1 | 1) => {
    if (!reviewsRef.current) return;
    reviewsRef.current.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  return (
    <PublicLayout>
      {/* HERO HORNO DE LEÑA */}
      <section className="wood-oven-hero text-white relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            {info?.abiertoAhora === false && (
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-amber-500/15 border border-amber-400/35 text-amber-200 text-xs font-semibold">
                <Clock className="w-4 h-4 text-amber-300 shrink-0" />
                <span>
                  Ahora estamos fuera de horario ({horarioHoy}). Puedes explorar nuestra carta.
                </span>
              </div>
            )}

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F5B700]/15 text-[#F5B700] border border-[#F5B700]/30 text-xs font-extrabold uppercase tracking-wide">
              <Flame className="w-3.5 h-3.5" /> Horno artesanal a la leña • Chincha Alta
            </div>

            <h1 className="font-display font-extrabold text-3xl sm:text-5xl leading-[1.08] tracking-tight">
              El sabor auténtico de{' '}
              <span className="text-[#F5B700]">Pizzería La Julita</span> directo a tu mesa
            </h1>

            <p className="text-sm sm:text-base text-white/80 max-w-xl leading-relaxed">
              Masa artesanal madurada con esmero, horneada a la leña con ingredientes frescos de Chincha. Pide en minutos para recojo en local o delivery.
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

            <div className="grid grid-cols-3 gap-3 pt-3 max-w-lg border-t border-white/10">
              <div className="pt-2">
                <p className="font-display font-extrabold text-base sm:text-lg text-[#F5B700] tabular-nums">
                  ~{settings?.tiempoEstimadoMin ?? 35} min
                </p>
                <p className="text-[11px] text-white/70 font-medium">Horno y entrega</p>
              </div>
              <div className="pt-2">
                <p className="font-display font-extrabold text-base sm:text-lg text-white">
                  Recojo / Delivery
                </p>
                <p className="text-[11px] text-white/70 font-medium">Cobertura Chincha Alta</p>
              </div>
              <div className="pt-2">
                <p className="font-display font-extrabold text-base sm:text-lg text-white">
                  Yape / Efectivo
                </p>
                <p className="text-[11px] text-white/70 font-medium">Sin recargos ocultos</p>
              </div>
            </div>
          </div>

          {/* FEATURED HERO CARD */}
          <div className="lg:col-span-5">
            <div className="bg-[#231915]/90 backdrop-blur-md border border-white/15 rounded-3xl overflow-hidden shadow-2xl">
              <div className="relative h-52 sm:h-60 overflow-hidden bg-[#1C1613]">
                <img
                  src={resolveProductImage(heroProduct?.imagenUrl, heroProduct?.nombre || 'La Julita')}
                  alt={heroProduct?.nombre || 'Pizza artesanal La Julita'}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1C1613] via-[#1C1613]/35 to-transparent" />
                <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-[#C81E1E] text-white text-[11px] font-extrabold uppercase tracking-wide shadow-sm">
                    Especialidad de la Casa
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold backdrop-blur-md ${
                      info?.abiertoAhora
                        ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                        : 'bg-red-500/25 text-red-100 border border-red-400/40'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        info?.abiertoAhora ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'
                      }`}
                    />
                    {info?.abiertoAhora ? 'Abierto' : 'Cerrado'}
                  </span>
                </div>
                <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-3">
                  <div>
                    <h2 className="font-display font-extrabold text-xl text-white">
                      {heroProduct?.nombre || 'Pizza La Julita'}
                    </h2>
                    <p className="text-xs text-white/75 line-clamp-1">
                      {heroProduct?.descripcion ||
                        'Mozzarella, pepperoni, jamón, tocino y toque artesanal.'}
                    </p>
                  </div>
                  {heroProduct && (
                    <span className="shrink-0 px-3 py-1 rounded-xl bg-[#F5B700] text-[#1C1613] font-display font-extrabold text-xs tabular-nums">
                      Desde {formatMoney(heroProduct.precioDesde ?? 0)}
                    </span>
                  )}
                </div>
              </div>

              <div className="p-5 space-y-3">
                <div className="text-xs text-white/80 space-y-1.5">
                  <p className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#F5B700] shrink-0" />
                    <span className="truncate">
                      {settings?.direccion || 'Calle Artemio Molina 110, Chincha Alta'}
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#F5B700] shrink-0" />
                    <span>Horario hoy: {horarioHoy}</span>
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  {heroProduct ? (
                    <button
                      type="button"
                      onClick={() => setSelectedProduct(heroProduct)}
                      className="touch-target rounded-xl btn-julita text-xs font-extrabold px-4"
                    >
                      Pedir {heroProduct.nombre}
                    </button>
                  ) : (
                    <Link
                      to="/catalogo"
                      className="touch-target rounded-xl btn-julita text-xs font-extrabold px-4 inline-flex items-center justify-center"
                    >
                      Explorar Carta
                    </Link>
                  )}
                  <a
                    href={`https://wa.me/${whatsappClean}`}
                    target="_blank"
                    rel="noreferrer"
                    className="touch-target rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs inline-flex items-center justify-center gap-2 transition px-4"
                  >
                    <MessageCircle className="w-4 h-4" /> WhatsApp directo
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAVORITAS DEL HORNO */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 sm:pt-14">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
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
                className="h-72 rounded-3xl bg-[#F3ECE2] animate-pulse border border-[var(--julita-border)]"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {featured.map((prod) => (
              <article
                key={prod.id}
                className="surface-card-interactive overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  <div className="relative aspect-[16/10] bg-[#F3ECE2] overflow-hidden">
                    <img
                      src={resolveProductImage(prod.imagenUrl, prod.nombre)}
                      alt={prod.nombre}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      {prod.etiqueta && (
                        <span className="px-2.5 py-1 rounded-full bg-[#1C1613]/85 backdrop-blur-sm text-[#F5B700] text-[11px] font-extrabold">
                          {prod.etiqueta}
                        </span>
                      )}
                    </div>
                    <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-xl bg-white/95 backdrop-blur-sm text-[#C81E1E] text-xs font-extrabold tabular-nums shadow-sm">
                      Desde {formatMoney(prod.precioDesde ?? 0)}
                    </span>
                  </div>

                  <div className="p-5 pb-3">
                    <h3 className="font-display font-extrabold text-lg text-[#1C1613]">
                      {prod.nombre}
                    </h3>
                    <p className="text-xs text-[#6E6057] mt-1.5 line-clamp-2 leading-relaxed">
                      {prod.descripcion || 'Masa artesanal a la leña con ingredientes frescos.'}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedProduct(prod)}
                    className="w-full touch-target rounded-xl btn-julita text-xs font-bold"
                  >
                    Elegir tamaño y pedir
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* CONÓCENOS • TRADICIÓN A LA LEÑA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14">
        <div className="surface-card p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#B84A27]">
              <Flame className="w-3.5 h-3.5" /> Conócenos • Tradición a la leña
            </span>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1613] leading-tight">
              De nuestro horno artesanal al corazón de Chincha Alta
            </h2>
            <p className="text-sm text-[#6E6057] leading-relaxed">
              En <strong className="text-[#1C1613]">Pizzería La Julita</strong> preparamos cada masa en el día y la horneamos a fuego de leña para lograr bordes crocantes, queso bien fundido y aromas auténticos en cada porción.
            </p>
            <p className="text-sm text-[#6E6057] leading-relaxed">
              Visítanos en{' '}
              <span className="font-semibold text-[#1C1613]">
                {settings?.direccion || 'Calle Artemio Molina 110, Chincha Alta'}
              </span>{' '}
              o síguenos para enterarte de nuestras promociones y noches especiales.
            </p>

            <div className="pt-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E6057] mb-2.5">
                Síguenos en redes
              </p>
              <div className="flex flex-wrap gap-2">
                {redes.instagram && (
                  <a
                    href={redes.instagram}
                    target="_blank"
                    rel="noreferrer"
                    className="touch-target px-4 rounded-xl bg-[#FAF7F2] hover:bg-[#F3ECE2] border border-[var(--julita-border)] text-xs font-bold text-[#1C1613] inline-flex items-center gap-1.5 transition"
                  >
                    Instagram <ExternalLink className="w-3.5 h-3.5 text-[#B84A27]" />
                  </a>
                )}
                {redes.facebook && (
                  <a
                    href={redes.facebook}
                    target="_blank"
                    rel="noreferrer"
                    className="touch-target px-4 rounded-xl bg-[#FAF7F2] hover:bg-[#F3ECE2] border border-[var(--julita-border)] text-xs font-bold text-[#1C1613] inline-flex items-center gap-1.5 transition"
                  >
                    Facebook <ExternalLink className="w-3.5 h-3.5 text-[#B84A27]" />
                  </a>
                )}
                {redes.tiktok && (
                  <a
                    href={redes.tiktok}
                    target="_blank"
                    rel="noreferrer"
                    className="touch-target px-4 rounded-xl bg-[#FAF7F2] hover:bg-[#F3ECE2] border border-[var(--julita-border)] text-xs font-bold text-[#1C1613] inline-flex items-center gap-1.5 transition"
                  >
                    TikTok <ExternalLink className="w-3.5 h-3.5 text-[#B84A27]" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* 5-CARD VISUAL COLLAGE */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="col-span-2 sm:col-span-2 row-span-2 relative rounded-2xl overflow-hidden min-h-[220px] sm:min-h-[280px] bg-[#F3ECE2]">
              <img
                src={COLLAGE_PHOTOS[0].src}
                alt={COLLAGE_PHOTOS[0].alt}
                loading="lazy"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
              <span className="absolute bottom-3 left-3 text-xs font-bold text-white">
                {COLLAGE_PHOTOS[0].caption}
              </span>
            </div>
            {COLLAGE_PHOTOS.slice(1).map((photo, idx) => (
              <div
                key={idx}
                className="relative rounded-2xl overflow-hidden aspect-[4/3] bg-[#F3ECE2]"
              >
                <img
                  src={photo.src}
                  alt={photo.alt}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                <span className="absolute bottom-2 left-2.5 right-2 text-[11px] font-bold text-white truncate">
                  {photo.caption}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* RESEÑAS DE CHINCHA (CARRUSEL) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14">
        <div className="flex items-end justify-between gap-4 mb-5">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#B84A27]">
              <Star className="w-3.5 h-3.5 fill-[#F5B700] text-[#F5B700]" /> Clientes felices
            </span>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1613] mt-1">
              Lo que dicen en Chincha
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollReviews(-1)}
              aria-label="Reseña anterior"
              className="touch-target w-11 h-11 rounded-xl bg-white border border-[var(--julita-border)] inline-flex items-center justify-center text-[#1C1613] hover:bg-[#F3ECE2] transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollReviews(1)}
              aria-label="Siguiente reseña"
              className="touch-target w-11 h-11 rounded-xl bg-white border border-[var(--julita-border)] inline-flex items-center justify-center text-[#1C1613] hover:bg-[#F3ECE2] transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          ref={reviewsRef}
          className="flex gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2"
        >
          {REVIEWS.map((rev) => (
            <article
              key={rev.id}
              className="snap-start shrink-0 w-[85%] sm:w-[46%] lg:w-[32%] surface-card p-5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center gap-1 text-[#F5B700]">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} className="w-4 h-4 fill-[#F5B700]" />
                  ))}
                </div>
                <p className="text-sm text-[#231B17] leading-relaxed">“{rev.texto}”</p>
              </div>
              <div className="pt-3 border-t border-[var(--julita-border)]">
                <p className="font-display font-extrabold text-sm text-[#1C1613]">
                  {rev.autor}
                </p>
                <p className="text-[11px] text-[#6E6057] font-medium">
                  {rev.zona} • {rev.pedido}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* UBICACIÓN + MAPA EMBEBIDO + HORARIOS */}
      <section id="ubicacion" className="max-w-7xl mx-auto px-4 sm:px-6 pt-14">
        <div className="surface-card p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            <div>
              <h2 className="font-display font-extrabold text-2xl text-[#1C1613]">
                Encuéntranos en Chincha Alta
              </h2>
              <p className="text-sm text-[#6E6057] mt-1">
                {settings?.direccion || 'Calle Artemio Molina 110, Chincha Alta 11701, Perú'}
              </p>
            </div>

            <div className="rounded-2xl overflow-hidden border border-[var(--julita-border)] bg-[#F3ECE2] h-64 sm:h-72">
              <iframe
                title="Ubicación Pizzería La Julita Chincha Alta"
                src="https://maps.google.com/maps?q=Calle+Artemio+Molina+110,+Chincha+Alta,+Peru&t=&z=16&ie=UTF8&iwloc=&output=embed"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="w-full h-full border-0"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href={mapsUrl}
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
                className="touch-target px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs inline-flex items-center gap-2 transition"
              >
                <MessageCircle className="w-4 h-4" /> {settings?.telefono || '+51 950 167 906'}
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#FAF7F2] rounded-2xl border border-[var(--julita-border)] p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-4">
                <h3 className="font-display font-extrabold text-base text-[#1C1613]">
                  Horarios de atención
                </h3>
                <span className="text-[11px] font-bold text-[#B84A27] bg-[#F5B700]/20 px-2.5 py-0.5 rounded-full">
                  Hora Perú
                </span>
              </div>
              <div className="space-y-2 text-xs">
                {(info?.schedules ?? []).map((s) => {
                  const isToday = s.diaSemana === todayIndex;
                  return (
                    <div
                      key={s.diaSemana}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border transition ${
                        isToday
                          ? 'bg-[#FFF5F3] border-[#C81E1E]/35 shadow-xs'
                          : 'bg-white border-[var(--julita-border)]'
                      }`}
                    >
                      <span className="font-bold text-[#1C1613] flex items-center gap-2">
                        {DAY_NAMES[s.diaSemana]}
                        {isToday && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#C81E1E] text-white font-extrabold uppercase">
                            Hoy
                          </span>
                        )}
                      </span>
                      <span
                        className={`tabular-nums font-semibold ${
                          s.abierto ? 'text-[#231B17]' : 'text-[#6E6057]'
                        }`}
                      >
                        {s.abierto ? `${s.horaInicio} – ${s.horaFin}` : 'Cerrado'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
            <p className="text-[11px] text-[#6E6057] mt-4 pt-3 border-t border-[var(--julita-border)]">
              Tiempo promedio en horno y despacho:{' '}
              <strong className="text-[#1C1613]">
                {settings?.tiempoEstimadoMin ?? 35} minutos
              </strong>
              .
            </p>
          </div>
        </div>
      </section>

      <ProductCustomSheet
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onConfirm={(sel) => {
          addItem(sel);
          setSelectedProduct(null);
          toast(`${sel.productNombre} agregado a tu pedido`, 'success');
        }}
      />
    </PublicLayout>
  );
}
