import React, { useEffect, useState } from 'react';
import { Check, Minus, Plus, X } from 'lucide-react';
import { catalogApi } from '../api/endpoints';
import { Addon, Presentation, Product } from '../types/domain';
import { resolveProductImage } from '../utils/catalogImages';
import { formatMoney } from '../utils/format';

export interface CustomSelectionResult {
  productId: string;
  productNombre: string;
  presentationId: string;
  presentationNombre: string;
  precioBase: number;
  cantidad: number;
  ingredientesRemovidos: string[];
  adicionales: Array<{ id: string; nombre: string; precio: number }>;
  observaciones: string;
}

function parseBaseIngredients(descripcion: string | null): string[] {
  if (!descripcion) return [];
  const cleaned = descripcion
    .replace(/\.$/, '')
    .replace(/^pasta de tomate,\s*/i, '')
    .replace(/^base de\s+/i, '');
  const parts = cleaned
    .split(/,| y /i)
    .map((s) => s.trim())
    .filter((s) => s.length > 2 && s.length < 36);
  return parts.length > 1 ? parts : [];
}

export function ProductCustomSheet({
  product,
  onClose,
  onConfirm,
}: {
  product: Product | null;
  onClose: () => void;
  onConfirm: (sel: CustomSelectionResult) => void;
}) {
  const [detail, setDetail] = useState<Product | null>(product);
  const [selectedPresId, setSelectedPresId] = useState<string>('');
  const [removedIngredients, setRemovedIngredients] = useState<string[]>([]);
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [observaciones, setObservaciones] = useState('');
  const [cantidad, setCantidad] = useState(1);

  useEffect(() => {
    if (!product) return;
    setDetail(product);
    const firstAvail =
      product.presentations.find((p) => p.disponible) ?? product.presentations[0];
    setSelectedPresId(firstAvail?.id ?? '');
    setRemovedIngredients([]);
    setSelectedAddonIds([]);
    setObservaciones('');
    setCantidad(1);

    void catalogApi
      .getProductDetail(product.id)
      .then((d) => setDetail(d))
      .catch(() => {});
  }, [product]);

  if (!product || !detail) return null;

  const presentations = detail.presentations ?? [];
  const selectedPres: Presentation | undefined =
    presentations.find((p) => p.id === selectedPresId) ?? presentations[0];
  const addons: Addon[] = (detail.addons ?? []).filter((a) => a.disponible);
  const baseIngredients = parseBaseIngredients(detail.descripcion);

  const selectedAddons = addons.filter((a) => selectedAddonIds.includes(a.id));
  const addonsTotal = selectedAddons.reduce((acc, a) => acc + Number(a.precio), 0);
  const unitPrice = Number(selectedPres?.precio ?? 0) + addonsTotal;
  const totalPrice = unitPrice * cantidad;

  const toggleIngredient = (ing: string) => {
    setRemovedIngredients((prev) =>
      prev.includes(ing) ? prev.filter((x) => x !== ing) : [...prev, ing],
    );
  };

  const toggleAddon = (id: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleSubmit = () => {
    if (!selectedPres || !selectedPres.disponible) return;
    onConfirm({
      productId: detail.id,
      productNombre: detail.nombre,
      presentationId: selectedPres.id,
      presentationNombre: selectedPres.nombre,
      precioBase: Number(selectedPres.precio),
      cantidad,
      ingredientesRemovidos: removedIngredients,
      adicionales: selectedAddons.map((a) => ({
        id: a.id,
        nombre: a.nombre,
        precio: Number(a.precio),
      })),
      observaciones: observaciones.trim(),
    });
  };

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        className="sheet-panel sheet-lg"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={`Personalizar ${detail.nombre}`}
      >
        {/* Cabecera fotográfica limpia */}
        <div className="relative h-44 sm:h-52 bg-[#29201B] shrink-0">
          <img
            src={resolveProductImage(detail.imagenUrl, detail.nombre)}
            alt={detail.nombre}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1C1613]/90 via-[#1C1613]/30 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            className="touch-target w-10 h-10 rounded-full bg-[#1C1613]/75 hover:bg-[#1C1613] text-white absolute top-3.5 right-3.5 inline-flex items-center justify-center transition"
            aria-label="Cerrar personalización"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="absolute bottom-3.5 left-5 right-5 text-white">
            {detail.etiqueta && (
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#F5B700] text-[#1C1613] mb-1.5">
                {detail.etiqueta}
              </span>
            )}
            <h3 className="font-display font-extrabold text-xl sm:text-2xl leading-tight">
              {detail.nombre}
            </h3>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto warm-scroll p-5 space-y-5">
          {detail.descripcion && (
            <p className="text-xs sm:text-sm text-[#6E6057] leading-relaxed">
              {detail.descripcion}
            </p>
          )}

          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="font-display font-bold text-sm text-[#1C1613]">
                1. Elige tu presentación
              </p>
              <span className="text-[11px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-[#FEF2F2] text-[#C81E1E]">
                Obligatorio
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {presentations.map((pres) => {
                const active = pres.id === selectedPres?.id;
                return (
                  <button
                    key={pres.id}
                    type="button"
                    disabled={!pres.disponible}
                    onClick={() => setSelectedPresId(pres.id)}
                    className={`touch-target px-3.5 py-2.5 rounded-xl border text-left transition ${
                      !pres.disponible
                        ? 'opacity-45 cursor-not-allowed bg-[#F3ECE2] border-[var(--julita-border)]'
                        : active
                          ? 'border-[#C81E1E] bg-[#FEF2F2] ring-2 ring-[#C81E1E]/20'
                          : 'border-[var(--julita-border)] bg-white hover:border-[#B84A27]/40'
                    }`}
                  >
                    <span className="block text-xs font-bold text-[#1C1613]">
                      {pres.nombre}
                    </span>
                    <span className="block text-sm font-extrabold text-[#C81E1E] tabular-nums mt-0.5">
                      {pres.disponible ? formatMoney(pres.precio) : 'Agotado'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {baseIngredients.length > 0 && (
            <div>
              <p className="font-display font-bold text-sm text-[#1C1613] mb-1">
                2. Ingredientes de la receta
              </p>
              <p className="text-[11px] text-[#6E6057] mb-2">
                Toca si deseas retirar alguno (sin reducción de precio).
              </p>
              <div className="flex flex-wrap gap-2">
                {baseIngredients.map((ing) => {
                  const removed = removedIngredients.includes(ing);
                  return (
                    <button
                      key={ing}
                      type="button"
                      onClick={() => toggleIngredient(ing)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                        removed
                          ? 'bg-[#FEF3C7] border-[#D97706]/50 text-[#B45309] line-through'
                          : 'bg-[#FAF7F2] border-[var(--julita-border)] text-[#231B17]'
                      }`}
                    >
                      {ing}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {addons.length > 0 && (
            <div>
              <p className="font-display font-bold text-sm text-[#1C1613] mb-2">
                Adicionales al gusto
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {addons.map((addon) => {
                  const checked = selectedAddonIds.includes(addon.id);
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      onClick={() => toggleAddon(addon.id)}
                      className={`touch-target px-3 py-2 rounded-xl border flex items-center justify-between text-xs font-bold transition ${
                        checked
                          ? 'border-[#15803D] bg-[#DCFCE7]/60 text-[#15803D]'
                          : 'border-[var(--julita-border)] bg-white text-[#231B17] hover:bg-[#FAF7F2]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 truncate">
                        {checked && <Check className="w-3.5 h-3.5 shrink-0" />}
                        {addon.nombre}
                      </span>
                      <span className="tabular-nums shrink-0 ml-2">
                        +{formatMoney(addon.precio)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="font-display font-bold text-sm text-[#1C1613] block mb-1.5">
              Indicaciones especiales (opcional · sin costo)
            </label>
            <input
              type="text"
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              maxLength={160}
              placeholder="Ej: Bien dorada, cortada en 8 tajadas, sin hielo..."
              className="input-warm"
            />
          </div>
        </div>

        <div className="p-4 sm:px-6 border-t border-[var(--julita-border)] bg-[#FAF7F2] flex items-center gap-3">
          <div className="inline-flex items-center rounded-xl border border-[var(--julita-border)] bg-white">
            <button
              type="button"
              onClick={() => setCantidad((c) => Math.max(1, c - 1))}
              className="touch-target inline-flex items-center justify-center rounded-l-xl hover:bg-[#F3ECE2]"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-9 text-center font-extrabold text-sm tabular-nums">
              {cantidad}
            </span>
            <button
              type="button"
              onClick={() => setCantidad((c) => c + 1)}
              className="touch-target inline-flex items-center justify-center rounded-r-xl hover:bg-[#F3ECE2]"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            disabled={!selectedPres || !selectedPres.disponible}
            onClick={handleSubmit}
            className="flex-1 touch-target rounded-2xl btn-julita text-sm px-4 flex items-center justify-between shadow-md"
          >
            <span>Agregar al pedido</span>
            <span className="tabular-nums">{formatMoney(totalPrice)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
