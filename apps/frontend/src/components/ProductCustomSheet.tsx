import React, { useEffect, useState } from 'react';
import { Check, Minus, Plus, X } from 'lucide-react';
import { catalogApi } from '../api/endpoints';
import { Addon, Presentation, Product } from '../types/domain';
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
        className="sheet-panel"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={`Personalizar ${detail.nombre}`}
      >
        <div className="px-5 py-4 border-b border-[#E6DFD5] flex items-start justify-between gap-3 bg-[#FAF7F2]">
          <div>
            <h3 className="font-display font-extrabold text-lg text-[#1C1613]">
              {detail.nombre}
            </h3>
            {detail.descripcion && (
              <p className="text-xs text-[#6E6057] mt-0.5">{detail.descripcion}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="touch-target inline-flex items-center justify-center rounded-xl text-[#6E6057] hover:bg-[#F3ECE2]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto warm-scroll p-5 space-y-5">
          <div>
            <p className="font-display font-bold text-sm text-[#1C1613] mb-2">
              Elige tu presentación *
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {presentations.map((pres) => {
                const active = pres.id === selectedPres?.id;
                return (
                  <button
                    key={pres.id}
                    type="button"
                    disabled={!pres.disponible}
                    onClick={() => setSelectedPresId(pres.id)}
                    className={`touch-target px-3 py-2.5 rounded-xl border text-left transition ${
                      !pres.disponible
                        ? 'opacity-45 cursor-not-allowed bg-[#F3ECE2] border-[#E6DFD5]'
                        : active
                          ? 'border-[#C81E1E] bg-[#FEF2F2] ring-2 ring-[#C81E1E]/20'
                          : 'border-[#E6DFD5] bg-white hover:border-[#B84A27]'
                    }`}
                  >
                    <span className="block text-xs font-bold text-[#1C1613]">
                      {pres.nombre}
                    </span>
                    <span className="block text-sm font-extrabold text-[#C81E1E] tabular-nums">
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
                Retirar ingredientes base (opcional)
              </p>
              <p className="text-[11px] text-[#6E6057] mb-2">
                Toca si deseas retirar alguno (no reduce el precio).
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
                          ? 'bg-[#FEF3C7] border-[#D97706] text-[#B45309] line-through'
                          : 'bg-[#FAF7F2] border-[#E6DFD5] text-[#231B17]'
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
                Ingredientes adicionales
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
                          : 'border-[#E6DFD5] bg-white text-[#231B17]'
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
              Observaciones de preparación (sin costo)
            </label>
            <input
              type="text"
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              maxLength={120}
              placeholder="Ej: Bien dorada, cortada en 8, sin hielo..."
              className="input-warm"
            />
          </div>
        </div>

        <div className="p-4 border-t border-[#E6DFD5] bg-white flex items-center gap-3">
          <div className="inline-flex items-center rounded-xl border border-[#E6DFD5] bg-[#FAF7F2]">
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
            className="flex-1 touch-target rounded-xl btn-julita text-sm px-4 flex items-center justify-between"
          >
            <span>Agregar al pedido</span>
            <span className="tabular-nums">{formatMoney(totalPrice)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
