import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import { catalogApi } from '../../api/endpoints';
import { ApiError } from '../../api/httpClient';
import { StaffShell } from '../../components/StaffShell';
import { useToast } from '../../components/ui/ToastProvider';
import { Addon, Category, Product } from '../../types/domain';
import { resolveProductImage } from '../../utils/catalogImages';
import { formatMoney, normalizeSearchText } from '../../utils/format';

interface PresentationDraft {
  nombre: string;
  precio: string;
  orden: number;
}

export default function AdminCatalogoPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState<'productos' | 'categorias' | 'adicionales'>('productos');
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [addons, setAddons] = useState<Addon[]>([]);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');

  // Modal Producto
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [prodNombre, setProdNombre] = useState('');
  const [prodCat, setProdCat] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [prodImg, setProdImg] = useState('');
  const [prodTag, setProdTag] = useState('');
  const [prodDestacado, setProdDestacado] = useState(false);
  const [prodPres, setProdPres] = useState<PresentationDraft[]>([
    { nombre: 'Mediana (30cm)', precio: '32', orden: 1 },
  ]);

  // Modal Categoría
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catNombre, setCatNombre] = useState('');
  const [catOrden, setCatOrden] = useState('1');

  // Modal Adicional
  const [addonModalOpen, setAddonModalOpen] = useState(false);
  const [editingAddon, setEditingAddon] = useState<Addon | null>(null);
  const [addonNombre, setAddonNombre] = useState('');
  const [addonPrecio, setAddonPrecio] = useState('5');
  const [addonCats, setAddonCats] = useState<string[]>([]);

  // Modal Confirmar Retiro
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const data = await catalogApi.getManageAll();
      setCategories(data.categories);
      setProducts(data.products);
      setAddons(data.addons);
    } catch {
      toast('Error cargando catálogo completo', 'error');
    }
  }, [toast]);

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

  const openNewProduct = () => {
    setEditingProduct(null);
    setProdNombre('');
    setProdCat(categories[0]?.id ?? '');
    setProdDesc('');
    setProdImg('');
    setProdTag('');
    setProdDestacado(false);
    setProdPres([
      { nombre: 'Personal (20cm)', precio: '18', orden: 1 },
      { nombre: 'Mediana (30cm)', precio: '30', orden: 2 },
      { nombre: 'Familiar (40cm)', precio: '42', orden: 3 },
    ]);
    setProdModalOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProduct(p);
    setProdNombre(p.nombre);
    setProdCat(p.categoryId);
    setProdDesc(p.descripcion ?? '');
    setProdImg(p.imagenUrl ?? '');
    setProdTag(p.etiqueta ?? '');
    setProdDestacado(p.destacado);
    setProdPres(
      p.presentations.length > 0
        ? p.presentations.map((pr, idx) => ({
            nombre: pr.nombre,
            precio: String(pr.precio),
            orden: pr.orden || idx + 1,
          }))
        : [{ nombre: 'Única', precio: '30', orden: 1 }],
    );
    setProdModalOpen(true);
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const validPres = prodPres
      .filter((pr) => pr.nombre.trim() && Number(pr.precio) > 0)
      .map((pr, idx) => ({
        nombre: pr.nombre.trim(),
        precio: Number(pr.precio),
        orden: idx + 1,
      }));
    if (validPres.length === 0) {
      toast('Agrega al menos una presentación con precio válido', 'error');
      return;
    }
    try {
      if (editingProduct) {
        await catalogApi.updateProduct(editingProduct.id, {
          categoryId: prodCat,
          nombre: prodNombre.trim(),
          descripcion: prodDesc.trim() || undefined,
          imagenUrl: prodImg.trim() || undefined,
          etiqueta: prodTag.trim() || undefined,
          destacado: prodDestacado,
          presentations: validPres,
        });
        toast('Producto actualizado correctamente', 'success');
      } else {
        await catalogApi.createProduct({
          categoryId: prodCat,
          nombre: prodNombre.trim(),
          slug: `${slugify(prodNombre)}-${Date.now().toString().slice(-4)}`,
          descripcion: prodDesc.trim() || undefined,
          imagenUrl: prodImg.trim() || undefined,
          etiqueta: prodTag.trim() || undefined,
          destacado: prodDestacado,
          presentations: validPres,
        });
        toast('Producto creado en la carta', 'success');
      }
      setProdModalOpen(false);
      await loadAll();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Error guardando producto.', 'error');
    }
  };

  const openNewCat = () => {
    setEditingCat(null);
    setCatNombre('');
    setCatOrden(String(categories.length + 1));
    setCatModalOpen(true);
  };

  const openEditCat = (c: Category) => {
    setEditingCat(c);
    setCatNombre(c.nombre);
    setCatOrden(String(c.orden));
    setCatModalOpen(true);
  };

  const saveCat = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingCat) {
        await catalogApi.updateCategory(editingCat.id, {
          nombre: catNombre.trim(),
          orden: Number(catOrden),
        });
        toast('Categoría actualizada', 'success');
      } else {
        await catalogApi.createCategory({
          nombre: catNombre.trim(),
          slug: slugify(catNombre),
          orden: Number(catOrden),
        });
        toast('Categoría creada', 'success');
      }
      setCatModalOpen(false);
      await loadAll();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Error guardando categoría.', 'error');
    }
  };

  const openNewAddon = () => {
    setEditingAddon(null);
    setAddonNombre('');
    setAddonPrecio('5');
    setAddonCats(categories[0] ? [categories[0].id] : []);
    setAddonModalOpen(true);
  };

  const openEditAddon = (a: Addon) => {
    setEditingAddon(a);
    setAddonNombre(a.nombre);
    setAddonPrecio(String(a.precio));
    setAddonCats(a.categoryIds ?? []);
    setAddonModalOpen(true);
  };

  const saveAddon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingAddon) {
        await catalogApi.updateAddon(editingAddon.id, {
          nombre: addonNombre.trim(),
          precio: Number(addonPrecio),
          categoryIds: addonCats,
        });
        toast('Adicional actualizado', 'success');
      } else {
        await catalogApi.createAddon({
          nombre: addonNombre.trim(),
          precio: Number(addonPrecio),
          categoryIds: addonCats,
        });
        toast('Adicional creado', 'success');
      }
      setAddonModalOpen(false);
      await loadAll();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Error guardando adicional.', 'error');
    }
  };

  const filteredProducts = useMemo(() => {
    const q = normalizeSearchText(search);
    return products.filter((p) => {
      if (catFilter !== 'all' && p.categoryId !== catFilter) return false;
      if (!q) return true;
      return normalizeSearchText(p.nombre).includes(q);
    });
  }, [products, search, catFilter]);

  return (
    <StaffShell
      title="Administración — Carta y Catálogo"
      headerRight={
        <button
          type="button"
          onClick={() => {
            if (tab === 'productos') openNewProduct();
            else if (tab === 'categorias') openNewCat();
            else openNewAddon();
          }}
          className="touch-target px-3.5 rounded-xl btn-julita text-xs inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          {tab === 'productos'
            ? 'Nuevo Producto'
            : tab === 'categorias'
              ? 'Nueva Categoría'
              : 'Nuevo Adicional'}
        </button>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            {(['productos', 'categorias', 'adicionales'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`touch-target px-4 rounded-full text-xs font-bold capitalize transition ${
                  tab === t
                    ? 'bg-[#C81E1E] text-white shadow-sm'
                    : 'bg-white border border-[var(--julita-border)] text-[#1C1613]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {tab === 'productos' && (
            <div className="flex flex-wrap gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-56">
                <Search className="w-4 h-4 text-[#6E6057] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar producto..."
                  className="input-warm pl-9 text-xs"
                />
              </div>
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                className="input-warm text-xs sm:w-52 whitespace-nowrap"
              >
                <option value="all">Todas las categorías</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* TAB PRODUCTOS */}
        {tab === 'productos' && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredProducts.map((p) => (
              <div key={p.id} className="surface-card overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="relative aspect-[16/9] bg-[#F3ECE2]">
                    <img
                      src={resolveProductImage(p.imagenUrl, p.nombre)}
                      alt={p.nombre}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                    {p.etiqueta && (
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#1C1613]/85 text-[#F5B700] text-[11px] font-extrabold">
                        {p.etiqueta}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        void catalogApi
                          .toggleProductAvailability(p.id, !p.disponible)
                          .then(() => {
                            toast(`${p.nombre} actualizado`, 'info');
                            void loadAll();
                          })
                      }
                      className={`absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold shadow-sm ${
                        p.disponible
                          ? 'bg-[#DCFCE7] text-[#15803D]'
                          : 'bg-[#FEE2E2] text-[#B91C1C]'
                      }`}
                    >
                      {p.disponible ? 'Disponible' : 'Agotado'}
                    </button>
                  </div>

                  <div className="p-4 space-y-2">
                    <h3 className="font-display font-extrabold text-base text-[#1C1613]">
                      {p.nombre}
                    </h3>
                    {p.descripcion && (
                      <p className="text-xs text-[#6E6057] line-clamp-2">{p.descripcion}</p>
                    )}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {p.presentations.map((pr) => (
                        <button
                          key={pr.id}
                          type="button"
                          onClick={() =>
                            void catalogApi
                              .togglePresentationAvailability(pr.id, !pr.disponible)
                              .then(() => {
                                toast(`Tamaño ${pr.nombre} actualizado`, 'info');
                                void loadAll();
                              })
                          }
                          className={`px-2 py-1 rounded-lg border text-[11px] font-semibold tabular-nums ${
                            pr.disponible
                              ? 'bg-[#FAF7F2] border-[var(--julita-border)] text-[#1C1613]'
                              : 'bg-[#FEE2E2] border-red-200 text-[#B91C1C] line-through'
                          }`}
                        >
                          {pr.nombre}: {formatMoney(pr.precio)}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => openEditProduct(p)}
                    className="flex-1 touch-target rounded-xl bg-[#FAF7F2] border border-[var(--julita-border)] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#F3ECE2]"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(p)}
                    aria-label="Retirar producto"
                    className="touch-target px-3 rounded-xl bg-[#FEE2E2] text-[#B91C1C] inline-flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB CATEGORÍAS */}
        {tab === 'categorias' && (
          <div className="surface-card divide-y divide-[var(--julita-border)]">
            {categories.map((c) => (
              <div
                key={c.id}
                className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <span className="font-display font-extrabold text-sm text-[#1C1613]">
                    #{c.orden} {c.nombre}
                  </span>
                  <span className="text-[#6E6057] ml-2">({c.slug})</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditCat(c)}
                    className="px-3 py-1.5 rounded-xl bg-[#FAF7F2] border border-[var(--julita-border)] font-bold inline-flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Editar
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void catalogApi
                        .updateCategory(c.id, { activo: !c.activo })
                        .then(() => {
                          toast(`Categoría ${c.nombre} actualizada`, 'info');
                          void loadAll();
                        })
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
              </div>
            ))}
          </div>
        )}

        {/* TAB ADICIONALES */}
        {tab === 'adicionales' && (
          <div className="surface-card divide-y divide-[var(--julita-border)]">
            {addons.map((a) => (
              <div
                key={a.id}
                className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <span className="font-display font-extrabold text-sm text-[#1C1613]">
                    {a.nombre}
                  </span>
                  <span className="ml-2 font-extrabold text-[#C81E1E] tabular-nums">
                    {formatMoney(a.precio)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditAddon(a)}
                    className="px-3 py-1.5 rounded-xl bg-[#FAF7F2] border border-[var(--julita-border)] font-bold inline-flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Editar
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void catalogApi
                        .toggleAddonAvailability(a.id, !a.disponible)
                        .then(() => {
                          toast(`Adicional ${a.nombre} actualizado`, 'info');
                          void loadAll();
                        })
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
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL PRODUCTO CREAR / EDITAR */}
      {prodModalOpen && (
        <div className="sheet-backdrop" onClick={() => setProdModalOpen(false)}>
          <form
            onSubmit={saveProduct}
            onClick={(e) => e.stopPropagation()}
            className="sheet-panel p-6 max-h-[90vh] overflow-y-auto warm-scroll space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[var(--julita-border)] pb-3">
              <h3 className="font-display font-extrabold text-lg text-[#1C1613]">
                {editingProduct ? `Editar ${editingProduct.nombre}` : 'Nuevo Producto'}
              </h3>
              <button type="button" onClick={() => setProdModalOpen(false)}>
                <X className="w-5 h-5 text-[#6E6057]" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-bold block mb-1">Nombre *</label>
                <input
                  required
                  value={prodNombre}
                  onChange={(e) => setProdNombre(e.target.value)}
                  className="input-warm"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Categoría *</label>
                <select
                  required
                  value={prodCat}
                  onChange={(e) => setProdCat(e.target.value)}
                  className="input-warm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="font-bold block mb-1">Descripción / Ingredientes</label>
                <input
                  value={prodDesc}
                  onChange={(e) => setProdDesc(e.target.value)}
                  placeholder="Mozzarella, salsa pomodoro, albahaca..."
                  className="input-warm"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">URL de imagen (opcional)</label>
                <input
                  value={prodImg}
                  onChange={(e) => setProdImg(e.target.value)}
                  placeholder="https://..."
                  className="input-warm"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Etiqueta promocional (opcional)</label>
                <input
                  value={prodTag}
                  onChange={(e) => setProdTag(e.target.value)}
                  placeholder="Ej: Más pedida, Casa"
                  className="input-warm"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={prodDestacado}
                onChange={(e) => setProdDestacado(e.target.checked)}
              />
              Mostrar en sección &ldquo;Especialidades La Julita&rdquo; de inicio
            </label>

            <div className="space-y-2 border-t border-[var(--julita-border)] pt-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#1C1613]">
                  Presentaciones y Precios
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setProdPres((prev) => [
                      ...prev,
                      { nombre: '', precio: '', orden: prev.length + 1 },
                    ])
                  }
                  className="px-2.5 py-1 rounded-lg bg-[#FAF7F2] border border-[var(--julita-border)] text-[11px] font-bold"
                >
                  + Agregar tamaño
                </button>
              </div>
              {prodPres.map((pr, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    required
                    value={pr.nombre}
                    onChange={(e) => {
                      const next = [...prodPres];
                      next[idx] = { ...pr, nombre: e.target.value };
                      setProdPres(next);
                    }}
                    placeholder="Ej: Familiar (40cm)"
                    className="col-span-6 input-warm text-xs"
                  />
                  <input
                    required
                    type="number"
                    step="0.50"
                    min="0.5"
                    value={pr.precio}
                    onChange={(e) => {
                      const next = [...prodPres];
                      next[idx] = { ...pr, precio: e.target.value };
                      setProdPres(next);
                    }}
                    placeholder="S/"
                    className="col-span-4 input-warm text-xs tabular-nums"
                  />
                  <button
                    type="button"
                    disabled={prodPres.length <= 1}
                    onClick={() =>
                      setProdPres((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="col-span-2 touch-target rounded-xl bg-[#FEE2E2] text-[#B91C1C] inline-flex items-center justify-center disabled:opacity-40"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProdModalOpen(false)}
                className="touch-target px-4 rounded-xl border border-[var(--julita-border)] text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex-1 touch-target rounded-xl btn-julita text-xs font-bold"
              >
                {editingProduct ? 'Guardar Cambios' : 'Crear Producto'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL CATEGORÍA */}
      {catModalOpen && (
        <div className="sheet-backdrop" onClick={() => setCatModalOpen(false)}>
          <form
            onSubmit={saveCat}
            onClick={(e) => e.stopPropagation()}
            className="sheet-panel p-6 space-y-4"
          >
            <h3 className="font-display font-extrabold text-lg">
              {editingCat ? `Editar ${editingCat.nombre}` : 'Nueva Categoría'}
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold block mb-1">Nombre *</label>
                <input
                  required
                  value={catNombre}
                  onChange={(e) => setCatNombre(e.target.value)}
                  className="input-warm"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Orden de visualización</label>
                <input
                  required
                  type="number"
                  value={catOrden}
                  onChange={(e) => setCatOrden(e.target.value)}
                  className="input-warm"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="touch-target px-4 rounded-xl border border-[var(--julita-border)] text-xs font-bold"
              >
                Cancelar
              </button>
              <button type="submit" className="flex-1 touch-target rounded-xl btn-julita text-xs font-bold">
                Guardar Categoría
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL ADICIONAL */}
      {addonModalOpen && (
        <div className="sheet-backdrop" onClick={() => setAddonModalOpen(false)}>
          <form
            onSubmit={saveAddon}
            onClick={(e) => e.stopPropagation()}
            className="sheet-panel p-6 space-y-4"
          >
            <h3 className="font-display font-extrabold text-lg">
              {editingAddon ? `Editar ${editingAddon.nombre}` : 'Nuevo Adicional'}
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold block mb-1">Nombre *</label>
                <input
                  required
                  value={addonNombre}
                  onChange={(e) => setAddonNombre(e.target.value)}
                  className="input-warm"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Precio (S/) *</label>
                <input
                  required
                  type="number"
                  step="0.50"
                  value={addonPrecio}
                  onChange={(e) => setAddonPrecio(e.target.value)}
                  className="input-warm tabular-nums"
                />
              </div>
              <div>
                <label className="font-bold block mb-1.5">Aplica a categorías:</label>
                <div className="flex flex-wrap gap-2">
                  {categories.map((c) => {
                    const checked = addonCats.includes(c.id);
                    return (
                      <label
                        key={c.id}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                          checked
                            ? 'bg-[#FEF2F2] border-[#C81E1E] text-[#C81E1E]'
                            : 'bg-[#FAF7F2] border-[var(--julita-border)]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="mr-1.5"
                          checked={checked}
                          onChange={(e) =>
                            setAddonCats((prev) =>
                              e.target.checked
                                ? [...prev, c.id]
                                : prev.filter((id) => id !== c.id),
                            )
                          }
                        />
                        {c.nombre}
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAddonModalOpen(false)}
                className="touch-target px-4 rounded-xl border border-[var(--julita-border)] text-xs font-bold"
              >
                Cancelar
              </button>
              <button type="submit" className="flex-1 touch-target rounded-xl btn-julita text-xs font-bold">
                Guardar Adicional
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL CONFIRMAR RETIRO */}
      {deleteTarget && (
        <div className="sheet-backdrop" onClick={() => setDeleteTarget(null)}>
          <div className="sheet-panel p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display font-extrabold text-lg text-[#B91C1C]">
              Retirar producto — {deleteTarget.nombre}
            </h3>
            <p className="text-xs text-[#6E6057]">
              ¿Seguro que deseas retirar este producto de la carta? Los pedidos históricos conservarán su registro intacto.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="touch-target px-4 rounded-xl border border-[var(--julita-border)] text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = deleteTarget.id;
                  setDeleteTarget(null);
                  void catalogApi.deleteProduct(id).then(() => {
                    toast('Producto retirado de la carta', 'success');
                    void loadAll();
                  });
                }}
                className="flex-1 touch-target rounded-xl bg-[#B91C1C] text-white font-bold text-xs"
              >
                Confirmar Retiro
              </button>
            </div>
          </div>
        </div>
      )}
    </StaffShell>
  );
}
