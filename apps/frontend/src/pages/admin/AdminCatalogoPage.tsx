import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { catalogApi } from '../../api/endpoints';
import { ApiError } from '../../api/httpClient';
import { StaffShell } from '../../components/StaffShell';
import { Addon, Category, Product } from '../../types/domain';
import { formatMoney } from '../../utils/format';

export default function AdminCatalogoPage() {
  const [tab, setTab] = useState<'productos' | 'categorias' | 'adicionales'>('productos');
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [addons, setAddons] = useState<Addon[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const [newProdNombre, setNewProdNombre] = useState('');
  const [newProdCat, setNewProdCat] = useState('');
  const [newProdDesc, setNewProdDesc] = useState('');
  const [newProdPrecio, setNewProdPrecio] = useState('35');

  const [newCatNombre, setNewCatNombre] = useState('');
  const [newAddonNombre, setNewAddonNombre] = useState('');
  const [newAddonPrecio, setNewAddonPrecio] = useState('5');

  const loadAll = useCallback(async () => {
    try {
      const data = await catalogApi.getManageAll();
      setCategories(data.categories);
      setProducts(data.products);
      setAddons(data.addons);
      if (!newProdCat && data.categories[0]) {
        setNewProdCat(data.categories[0].id);
      }
    } catch {
      // ignore
    }
  }, [newProdCat]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const slugify = (s: string) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      await catalogApi.createProduct({
        categoryId: newProdCat,
        nombre: newProdNombre.trim(),
        slug: slugify(newProdNombre) + '-' + Date.now().toString().slice(-4),
        descripcion: newProdDesc.trim() || undefined,
        presentations: [
          { nombre: 'Única', precio: Number(newProdPrecio), orden: 1 },
        ],
      });
      setNewProdNombre('');
      setNewProdDesc('');
      setMsg('Producto creado.');
      await loadAll();
    } catch (err) {
      setMsg(err instanceof ApiError ? err.message : 'Error al crear producto.');
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      await catalogApi.createCategory({
        nombre: newCatNombre.trim(),
        slug: slugify(newCatNombre),
        orden: categories.length + 1,
      });
      setNewCatNombre('');
      setMsg('Categoría creada.');
      await loadAll();
    } catch (err) {
      setMsg(err instanceof ApiError ? err.message : 'Error al crear categoría.');
    }
  };

  const handleCreateAddon = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      await catalogApi.createAddon({
        nombre: newAddonNombre.trim(),
        precio: Number(newAddonPrecio),
        categoryIds: categories[0] ? [categories[0].id] : [],
      });
      setNewAddonNombre('');
      setMsg('Adicional creado.');
      await loadAll();
    } catch (err) {
      setMsg(err instanceof ApiError ? err.message : 'Error al crear adicional.');
    }
  };

  return (
    <StaffShell title="Administración — Catálogo">
      <div className="space-y-5">
        <div className="flex gap-2">
          {(['productos', 'categorias', 'adicionales'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`touch-target px-4 rounded-full text-xs font-bold border capitalize ${
                tab === t
                  ? 'bg-[#C81E1E] text-white border-[#C81E1E]'
                  : 'bg-white border-[#E6DFD5]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {msg && (
          <div className="rounded-xl bg-[#1C1613] text-white px-4 py-2.5 text-xs font-semibold">
            {msg}
          </div>
        )}

        {tab === 'productos' && (
          <div className="space-y-4">
            <form
              onSubmit={handleCreateProduct}
              className="bg-white rounded-3xl border border-[#E6DFD5] p-4 grid grid-cols-1 sm:grid-cols-5 gap-3"
            >
              <input
                required
                value={newProdNombre}
                onChange={(e) => setNewProdNombre(e.target.value)}
                placeholder="Nombre producto"
                className="input-warm text-xs"
              />
              <select
                value={newProdCat}
                onChange={(e) => setNewProdCat(e.target.value)}
                className="input-warm text-xs"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
              <input
                value={newProdDesc}
                onChange={(e) => setNewProdDesc(e.target.value)}
                placeholder="Ingredientes / descripción"
                className="input-warm text-xs"
              />
              <input
                required
                type="number"
                step="0.50"
                min="0.50"
                value={newProdPrecio}
                onChange={(e) => setNewProdPrecio(e.target.value)}
                placeholder="Precio S/"
                className="input-warm text-xs"
              />
              <button
                type="submit"
                className="touch-target rounded-xl btn-julita text-xs inline-flex items-center justify-center gap-1"
              >
                <Plus className="w-4 h-4" /> Crear Producto
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {products.map((p) => (
                <div
                  key={p.id}
                  className="bg-white rounded-2xl border border-[#E6DFD5] p-4 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-display font-bold text-sm">{p.nombre}</p>
                    <p className="text-[#6E6057]">
                      {p.presentations
                        .map((pr) => `${pr.nombre}: ${formatMoney(pr.precio)}`)
                        .join(' · ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        void catalogApi
                          .toggleProductAvailability(p.id, !p.disponible)
                          .then(() => loadAll())
                      }
                      className={`px-3 py-1.5 rounded-full font-bold ${
                        p.disponible
                          ? 'bg-[#DCFCE7] text-[#15803D]'
                          : 'bg-[#FEE2E2] text-[#B91C1C]'
                      }`}
                    >
                      {p.disponible ? 'Disponible' : 'Agotado'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void catalogApi.deleteProduct(p.id).then(() => loadAll())
                      }
                      className="p-2 text-[#B91C1C]"
                      title="Dar de baja"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'categorias' && (
          <div className="space-y-4">
            <form
              onSubmit={handleCreateCategory}
              className="bg-white rounded-3xl border border-[#E6DFD5] p-4 flex gap-3"
            >
              <input
                required
                value={newCatNombre}
                onChange={(e) => setNewCatNombre(e.target.value)}
                placeholder="Nueva categoría"
                className="input-warm text-xs"
              />
              <button type="submit" className="touch-target px-5 rounded-xl btn-julita text-xs shrink-0">
                Crear
              </button>
            </form>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {categories.map((c) => (
                <div
                  key={c.id}
                  className="bg-white rounded-2xl border border-[#E6DFD5] p-4 flex items-center justify-between text-xs"
                >
                  <span className="font-bold text-sm">{c.nombre}</span>
                  <button
                    type="button"
                    onClick={() =>
                      void catalogApi
                        .updateCategory(c.id, { activo: !c.activo })
                        .then(() => loadAll())
                        .catch((err) =>
                          setMsg(err instanceof ApiError ? err.message : 'Error'),
                        )
                    }
                    className={`px-3 py-1.5 rounded-full font-bold ${
                      c.activo
                        ? 'bg-[#DCFCE7] text-[#15803D]'
                        : 'bg-[#FEE2E2] text-[#B91C1C]'
                    }`}
                  >
                    {c.activo ? 'Activa' : 'Inactiva'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'adicionales' && (
          <div className="space-y-4">
            <form
              onSubmit={handleCreateAddon}
              className="bg-white rounded-3xl border border-[#E6DFD5] p-4 flex flex-wrap gap-3"
            >
              <input
                required
                value={newAddonNombre}
                onChange={(e) => setNewAddonNombre(e.target.value)}
                placeholder="Nombre adicional"
                className="input-warm text-xs flex-1"
              />
              <input
                required
                type="number"
                step="0.50"
                min="0"
                value={newAddonPrecio}
                onChange={(e) => setNewAddonPrecio(e.target.value)}
                className="input-warm text-xs w-28"
              />
              <button type="submit" className="touch-target px-5 rounded-xl btn-julita text-xs">
                Crear Adicional
              </button>
            </form>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {addons.map((a) => (
                <div
                  key={a.id}
                  className="bg-white rounded-2xl border border-[#E6DFD5] p-4 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-bold text-sm">{a.nombre}</p>
                    <p className="text-[#C81E1E] font-bold tabular-nums">
                      {formatMoney(a.precio)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void catalogApi
                        .toggleAddonAvailability(a.id, !a.disponible)
                        .then(() => loadAll())
                    }
                    className={`px-3 py-1.5 rounded-full font-bold ${
                      a.disponible
                        ? 'bg-[#DCFCE7] text-[#15803D]'
                        : 'bg-[#FEE2E2] text-[#B91C1C]'
                    }`}
                  >
                    {a.disponible ? 'Disponible' : 'Agotado'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </StaffShell>
  );
}
