import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { CartItem } from '../types/domain';

const CART_STORAGE_KEY = 'julita_cart_v1';

interface CartContextValue {
  items: CartItem[];
  count: number;
  subtotal: number;
  addItem: (item: Omit<CartItem, 'key'>) => void;
  updateQty: (key: string, cantidad: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function readCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

function saveCart(items: CartItem[]) {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

export function computeItemUnitPrice(item: Pick<CartItem, 'precioBase' | 'adicionales'>): number {
  const addonsSum = item.adicionales.reduce((acc, a) => acc + Number(a.precio), 0);
  return Number((Number(item.precioBase) + addonsSum).toFixed(2));
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => readCart());

  const updateAndSave = useCallback((updater: (prev: CartItem[]) => CartItem[]) => {
    setItems((prev) => {
      const next = updater(prev);
      saveCart(next);
      return next;
    });
  }, []);

  const addItem = useCallback(
    (incoming: Omit<CartItem, 'key'>) => {
      const addonIds = incoming.adicionales.map((a) => a.id).sort().join(',');
      const removed = [...incoming.ingredientesRemovidos].sort().join(',');
      const obs = incoming.observaciones.trim();
      const key = `${incoming.presentationId}|${addonIds}|${removed}|${obs}`;

      updateAndSave((prev) => {
        const idx = prev.findIndex((i) => i.key === key);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = {
            ...copy[idx],
            cantidad: copy[idx].cantidad + incoming.cantidad,
          };
          return copy;
        }
        return [...prev, { ...incoming, key }];
      });
    },
    [updateAndSave],
  );

  const updateQty = useCallback(
    (key: string, cantidad: number) => {
      updateAndSave((prev) => {
        if (cantidad < 1) return prev.filter((i) => i.key !== key);
        return prev.map((i) => (i.key === key ? { ...i, cantidad } : i));
      });
    },
    [updateAndSave],
  );

  const removeItem = useCallback(
    (key: string) => {
      updateAndSave((prev) => prev.filter((i) => i.key !== key));
    },
    [updateAndSave],
  );

  const clearCart = useCallback(() => {
    updateAndSave(() => []);
  }, [updateAndSave]);

  const summary = useMemo(() => {
    let count = 0;
    let subtotal = 0;
    for (const item of items) {
      count += item.cantidad;
      subtotal += computeItemUnitPrice(item) * item.cantidad;
    }
    return { count, subtotal: Number(subtotal.toFixed(2)) };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        count: summary.count,
        subtotal: summary.subtotal,
        addItem,
        updateQty,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
