import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ShoppingBag, SlidersHorizontal, Sparkles } from 'lucide-react';
import { catalogApi } from '../../api/endpoints';
import { ProductCustomSheet } from '../../components/ProductCustomSheet';
import { PublicLayout } from '../../components/PublicLayout';
import { useBusiness } from '../../context/BusinessContext';
import { useCart } from '../../context/CartContext';
import { Category, Product } from '../../types/domain';
import { formatMoney, normalizeSearchText } from '../../utils/format';

export default function CatalogoPage() {
  const { info } = useBusiness();
  const { addItem, count, subtotal } = useCart();
  const navigate = useNavigate();

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);

  useEffect(() => {
    void Promise.all([catalogApi.getCategories(), catalogApi.getProducts()])
      .then(([cats, prods]) => {
        setCategories(cats);
        setProducts(prods);
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredProducts = useMemo(() => {
    const q = normalizeSearchText(search);
    return products.filter((p) => {
      if (selectedCat !== 'all' && p.categoryId !== selectedCat) return false;
      if (!q) return true;
      return (
        normalizeSearchText(p.nombre).includes(q) ||
        normalizeSearchText(p.descripcion ?? '').includes(q)
      );
    });
  }, [products, selectedCat, search]);

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-24 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1613]">
              Carta Digital
            </h1>
            <p className="text-sm text-[#6E6057]">
              Elige tu presentación favorita y personaliza ingredientes.
            </p>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-[#6E6057] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar pizza, ingrediente o bebida..."
              className="input-warm pl-10"
            />
          </div>
        </div>

        {info?.abiertoAhora === false && (
          <div className="rounded-2xl bg-[#FEF3C7] border border-[#D97706]/30 px-4 py-3 text-xs sm:text-sm text-[#B45309] font-semibold">
            El local se encuentra fuera de horario comercial. Puedes consultar la carta informativa; los pedidos web se habilitan en horario de atención.
          </div>
        )}

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setSelectedCat('all')}
            className={`touch-target shrink-0 px-4 rounded-full text-xs font-bold border transition ${
              selectedCat === 'all'
                ? 'bg-[#C81E1E] text-white border-[#C81E1E]'
                : 'bg-white text-[#231B17] border-[#E6DFD5] hover:border-[#B84A27]'
            }`}
          >
            Todos ({products.length})
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedCat(c.id)}
              className={`touch-target shrink-0 px-4 rounded-full text-xs font-bold border transition ${
                selectedCat === c.id
                  ? 'bg-[#C81E1E] text-white border-[#C81E1E]'
                  : 'bg-white text-[#231B17] border-[#E6DFD5] hover:border-[#B84A27]'
              }`}
            >
              {c.nombre}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-44 rounded-3xl bg-[#F3ECE2] animate-pulse border border-[#E6DFD5]"
              />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#E6DFD5] p-10 text-center">
            <SlidersHorizontal className="w-8 h-8 text-[#6E6057]/50 mx-auto mb-2" />
            <p className="font-display font-bold text-[#1C1613]">
              No encontramos productos con esa búsqueda
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCat('all');
                setSearch('');
              }}
              className="mt-3 text-xs font-bold text-[#C81E1E] hover:underline"
            >
              Ver toda la carta
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProducts.map((prod) => (
              <div
                key={prod.id}
                className="bg-white rounded-3xl border border-[#E6DFD5] p-5 flex flex-col justify-between shadow-sm hover:shadow-md transition"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <h2 className="font-display font-extrabold text-base sm:text-lg text-[#1C1613]">
                        {prod.nombre}
                      </h2>
                      {prod.destacado && (
                        <Sparkles className="w-4 h-4 text-[#D97706] shrink-0" />
                      )}
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#FEF2F2] text-[#C81E1E] text-xs font-extrabold tabular-nums shrink-0">
                      Desde {formatMoney(prod.precioDesde ?? 0)}
                    </span>
                  </div>
                  {prod.descripcion && (
                    <p className="text-xs text-[#6E6057] mt-2 leading-relaxed">
                      {prod.descripcion}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {prod.presentations
                      .filter((pr) => pr.disponible)
                      .map((pr) => (
                        <span
                          key={pr.id}
                          className="text-[11px] px-2 py-0.5 rounded-lg bg-[#FAF7F2] border border-[#E6DFD5] text-[#231B17] font-semibold tabular-nums"
                        >
                          {pr.nombre}: {formatMoney(pr.precio)}
                        </span>
                      ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveProduct(prod)}
                  className="mt-4 w-full touch-target rounded-xl btn-julita text-xs font-bold"
                >
                  Personalizar y agregar
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {count > 0 && (
        <div className="fixed bottom-4 inset-x-4 sm:left-auto sm:right-6 sm:w-96 z-30">
          <button
            type="button"
            disabled={info?.abiertoAhora === false}
            onClick={() => navigate('/checkout')}
            className="w-full touch-target rounded-2xl btn-julita px-5 py-3.5 shadow-xl flex items-center justify-between text-sm"
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="w-4 h-4" />
              Ir a confirmar ({count})
            </span>
            <span className="font-display font-extrabold tabular-nums">
              {formatMoney(subtotal)}
            </span>
          </button>
        </div>
      )}

      <ProductCustomSheet
        product={activeProduct}
        onClose={() => setActiveProduct(null)}
        onConfirm={(sel) => {
          addItem(sel);
          setActiveProduct(null);
        }}
      />
    </PublicLayout>
  );
}
