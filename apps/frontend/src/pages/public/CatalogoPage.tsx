import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Minus,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { catalogApi } from '../../api/endpoints';
import { ProductCustomSheet } from '../../components/ProductCustomSheet';
import { CartDrawer, PublicLayout } from '../../components/PublicLayout';
import { useToast } from '../../components/ui/ToastProvider';
import { useBusiness } from '../../context/BusinessContext';
import { computeItemUnitPrice, useCart } from '../../context/CartContext';
import { Category, Product } from '../../types/domain';
import { resolveProductImage } from '../../utils/catalogImages';
import { formatMoney, normalizeSearchText } from '../../utils/format';

export default function CatalogoPage() {
  const { info } = useBusiness();
  const { items, addItem, updateQty, removeItem, count, subtotal } = useCart();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  const loadCatalog = useCallback(() => {
    setLoading(true);
    setLoadError(false);
    void Promise.all([catalogApi.getCategories(), catalogApi.getProducts()])
      .then(([cats, prods]) => {
        setCategories(cats);
        setProducts(prods);
      })
      .catch(() => {
        setLoadError(true);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  // Soporte de ?producto=<id> para abrir directamente la hoja de personalización
  useEffect(() => {
    const prodId = searchParams.get('producto');
    if (!prodId || products.length === 0) return;
    const found = products.find((p) => p.id === prodId);
    if (found) {
      setActiveProduct(found);
      searchParams.delete('producto');
      setSearchParams(searchParams, { replace: true });
    }
  }, [products, searchParams, setSearchParams]);

  const filteredProducts = useMemo(() => {
    const q = normalizeSearchText(search);
    return products.filter((p) => {
      if (selectedCat !== 'all' && p.categoryId !== selectedCat) return false;
      if (!q) return true;
      return (
        normalizeSearchText(p.nombre).includes(q) ||
        normalizeSearchText(p.descripcion ?? '').includes(q) ||
        normalizeSearchText(p.etiqueta ?? '').includes(q)
      );
    });
  }, [products, selectedCat, search]);

  return (
    <PublicLayout hideCartButton>
      {/* CABECERA CARTA CON BÚSQUEDA */}
      <section className="wood-oven-hero text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-9 flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div className="space-y-1.5">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#F5B700]">
              Horno de leña • Carta del día
            </span>
            <h1 className="font-display font-extrabold text-2xl sm:text-4xl">
              Carta Digital
            </h1>
            <p className="text-xs sm:text-sm text-white/80 max-w-xl">
              Elige tu pizza favorita, selecciona tamaño y personaliza ingredientes o adicionales al instante.
            </p>
          </div>

          <div className="relative w-full md:w-96">
            <Search className="w-4 h-4 text-[#6E6057] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar pizza, ingrediente o bebida..."
              aria-label="Buscar en la carta"
              className="w-full h-11 rounded-2xl bg-white text-[#1C1613] placeholder:text-[#6E6057] pl-10 pr-10 text-sm font-medium shadow-md focus:outline-none focus:ring-2 focus:ring-[#F5B700]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full hover:bg-[#F3ECE2] inline-flex items-center justify-center text-[#6E6057]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* BARRA STICKY DE CATEGORÍAS */}
      <div className="sticky top-16 sm:top-[72px] z-30 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[var(--julita-border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedCat('all')}
            className={`touch-target shrink-0 px-4 rounded-full text-xs font-bold transition ${
              selectedCat === 'all'
                ? 'bg-[#C81E1E] text-white shadow-sm'
                : 'bg-white text-[#231B17] border border-[var(--julita-border)] hover:border-[#B84A27]'
            }`}
          >
            Todos ({products.length})
          </button>
          {categories.map((c) => {
            const catCount = products.filter((p) => p.categoryId === c.id).length;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCat(c.id)}
                className={`touch-target shrink-0 px-4 rounded-full text-xs font-bold transition ${
                  selectedCat === c.id
                    ? 'bg-[#C81E1E] text-white shadow-sm'
                    : 'bg-white text-[#231B17] border border-[var(--julita-border)] hover:border-[#B84A27]'
                }`}
              >
                {c.nombre} ({catCount})
              </button>
            );
          })}
        </div>
      </div>

      {/* CONTENIDO PRINCIPAL + CARRITO LATERAL EN DESKTOP */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-28 lg:pb-12">
        {info?.abiertoAhora === false && (
          <div className="mb-5 rounded-2xl bg-[#FEF3C7] border border-[#D97706]/30 px-4 py-3 text-xs sm:text-sm text-[#B45309] font-semibold flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              El local se encuentra fuera de horario comercial. Puedes consultar la carta; el envío de pedidos se habilita al abrir.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* PRODUCTOS */}
          <div className="lg:col-span-8">
            {loadError ? (
              <div className="surface-card p-10 text-center space-y-3">
                <AlertTriangle className="w-9 h-9 text-[#C81E1E] mx-auto" />
                <p className="font-display font-bold text-[#1C1613]">
                  No pudimos cargar la carta en este momento
                </p>
                <p className="text-xs text-[#6E6057]">
                  Verifica tu conexión e intenta nuevamente.
                </p>
                <button
                  type="button"
                  onClick={loadCatalog}
                  className="touch-target px-5 rounded-xl btn-julita text-xs inline-flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" /> Reintentar
                </button>
              </div>
            ) : loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div
                    key={n}
                    className="h-72 rounded-3xl bg-[#F3ECE2] animate-pulse border border-[var(--julita-border)]"
                  />
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="surface-card p-10 text-center space-y-3">
                <SlidersHorizontal className="w-8 h-8 text-[#6E6057]/50 mx-auto" />
                <p className="font-display font-bold text-[#1C1613]">
                  No encontramos productos con esa búsqueda
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCat('all');
                    setSearch('');
                  }}
                  className="touch-target px-4 rounded-xl bg-[#FAF7F2] border border-[var(--julita-border)] text-xs font-bold text-[#C81E1E] hover:bg-[#F3ECE2]"
                >
                  Ver toda la carta
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredProducts.map((prod) => {
                  const availablePresentations = prod.presentations.filter((pr) => pr.disponible);
                  return (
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
                          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                            {prod.etiqueta && (
                              <span className="px-2.5 py-0.5 rounded-full bg-[#1C1613]/85 backdrop-blur-sm text-[#F5B700] text-[11px] font-extrabold">
                                {prod.etiqueta}
                              </span>
                            )}
                            {prod.destacado && !prod.etiqueta && (
                              <span className="px-2.5 py-0.5 rounded-full bg-[#C81E1E]/90 text-white text-[11px] font-extrabold inline-flex items-center gap-1">
                                <Sparkles className="w-3 h-3" /> Favorita
                              </span>
                            )}
                          </div>
                          <span className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-xl bg-white/95 text-[#C81E1E] text-xs font-extrabold tabular-nums shadow-sm">
                            Desde {formatMoney(prod.precioDesde ?? 0)}
                          </span>
                        </div>

                        <div className="p-4 sm:p-5 pb-3">
                          <h2 className="font-display font-extrabold text-base sm:text-lg text-[#1C1613]">
                            {prod.nombre}
                          </h2>
                          {prod.descripcion && (
                            <p className="text-xs text-[#6E6057] mt-1.5 line-clamp-2 leading-relaxed">
                              {prod.descripcion}
                            </p>
                          )}
                          <div className="flex flex-wrap gap-1.5 mt-3">
                            {availablePresentations.map((pr) => (
                              <span
                                key={pr.id}
                                className="text-[11px] px-2 py-0.5 rounded-lg bg-[#FAF7F2] border border-[var(--julita-border)] text-[#231B17] font-semibold tabular-nums"
                              >
                                {pr.nombre}: {formatMoney(pr.precio)}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-2">
                        <button
                          type="button"
                          onClick={() => setActiveProduct(prod)}
                          className="w-full touch-target rounded-xl btn-julita text-xs font-bold"
                        >
                          Personalizar y agregar
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* ASIDE CARRITO DESKTOP */}
          <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-36">
            <div className="surface-card overflow-hidden">
              <div className="px-5 py-4 border-b border-[var(--julita-border)] bg-[#FAF7F2] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-[#C81E1E]" />
                  <h2 className="font-display font-extrabold text-base text-[#1C1613]">
                    Tu Pedido ({count})
                  </h2>
                </div>
                {count > 0 && (
                  <span className="font-display font-extrabold text-sm text-[#C81E1E] tabular-nums">
                    {formatMoney(subtotal)}
                  </span>
                )}
              </div>

              <div className="p-4 max-h-[52vh] overflow-y-auto warm-scroll space-y-3">
                {items.length === 0 ? (
                  <div className="py-10 text-center space-y-2">
                    <div className="w-12 h-12 rounded-2xl bg-[#FAF7F2] text-[#B84A27]/60 flex items-center justify-center mx-auto">
                      <ShoppingBag className="w-6 h-6" />
                    </div>
                    <p className="font-display font-bold text-sm text-[#1C1613]">
                      Aún no agregas productos
                    </p>
                    <p className="text-xs text-[#6E6057]">
                      Selecciona una pizza o bebida para armar tu pedido.
                    </p>
                  </div>
                ) : (
                  items.map((item) => {
                    const unit = computeItemUnitPrice(item);
                    return (
                      <div
                        key={item.key}
                        className="p-3 rounded-2xl bg-[#FAF7F2] border border-[var(--julita-border)] space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-display font-bold text-xs text-[#1C1613] truncate">
                              {item.productNombre}
                            </p>
                            <p className="text-[11px] text-[#6E6057]">
                              {item.presentationNombre} · {formatMoney(unit)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(item.key)}
                            aria-label="Eliminar producto"
                            className="text-[#6E6057] hover:text-[#B91C1C] p-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {item.adicionales.length > 0 && (
                          <p className="text-[11px] text-[#6E6057]">
                            + {item.adicionales.map((a) => a.nombre).join(', ')}
                          </p>
                        )}
                        {item.ingredientesRemovidos.length > 0 && (
                          <p className="text-[11px] text-[#B45309]">
                            Sin: {item.ingredientesRemovidos.join(', ')}
                          </p>
                        )}

                        <div className="flex items-center justify-between pt-1">
                          <div className="inline-flex items-center rounded-xl bg-white border border-[var(--julita-border)]">
                            <button
                              type="button"
                              onClick={() => updateQty(item.key, item.cantidad - 1)}
                              aria-label="Restar cantidad"
                              className="w-8 h-8 inline-flex items-center justify-center text-[#231B17]"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-7 text-center text-xs font-extrabold tabular-nums">
                              {item.cantidad}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(item.key, item.cantidad + 1)}
                              aria-label="Aumentar cantidad"
                              className="w-8 h-8 inline-flex items-center justify-center text-[#231B17]"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <span className="font-display font-extrabold text-xs text-[#1C1613] tabular-nums">
                            {formatMoney(unit * item.cantidad)}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {items.length > 0 && (
                <div className="p-4 border-t border-[var(--julita-border)] bg-white space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-[#6E6057]">Subtotal</span>
                    <span className="font-display font-extrabold text-lg text-[#C81E1E] tabular-nums">
                      {formatMoney(subtotal)}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={info?.abiertoAhora === false}
                    onClick={() => navigate('/checkout')}
                    className="w-full touch-target rounded-2xl btn-julita text-sm font-bold"
                  >
                    Confirmar Pedido
                  </button>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* BARRA MÓVIL FLOTANTE */}
      {count > 0 && (
        <div className="lg:hidden fixed bottom-3 inset-x-3 z-30 flex items-center gap-2 bg-[#1C1613] text-white p-2 rounded-2xl shadow-2xl border border-white/10">
          <button
            type="button"
            onClick={() => setMobileCartOpen(true)}
            className="flex-1 touch-target px-3 text-left flex items-center justify-between"
          >
            <span className="inline-flex items-center gap-2 text-xs font-bold">
              <ShoppingBag className="w-4 h-4 text-[#F5B700]" />
              {count} {count === 1 ? 'producto' : 'productos'}
            </span>
            <span className="font-display font-extrabold text-sm text-[#F5B700] tabular-nums">
              {formatMoney(subtotal)}
            </span>
          </button>
          <button
            type="button"
            disabled={info?.abiertoAhora === false}
            onClick={() => navigate('/checkout')}
            className="touch-target px-4 rounded-xl btn-julita text-xs font-extrabold shrink-0"
          >
            Ir a pagar
          </button>
        </div>
      )}

      <CartDrawer open={mobileCartOpen} onClose={() => setMobileCartOpen(false)} />

      <ProductCustomSheet
        product={activeProduct}
        onClose={() => setActiveProduct(null)}
        onConfirm={(sel) => {
          addItem(sel);
          setActiveProduct(null);
          toast(`${sel.productNombre} agregado a tu pedido`, 'success');
        }}
      />
    </PublicLayout>
  );
}
