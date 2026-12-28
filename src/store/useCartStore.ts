import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { CatalogCategory, CatalogItem, CreateRequestItem } from '../types/api.types';
import { calcUnitPrice } from '../lib/pricing';
import type { VariantSelection } from '../lib/pricing';

export interface CartLine {
  /** Kunci unik: item + kombinasi variant. Item identik digabung. */
  key: string;
  catalogItemId: string;
  category: CatalogCategory;
  name: string;
  quantity: number;
  unitPrice: number;
  selection: VariantSelection;
  /** Ringkasan opsi untuk tampilan, mis. "Pedas, Extra Telur" */
  summary: string;
}

interface CartState {
  lines: CartLine[];
  addItem: (item: CatalogItem, selection: VariantSelection, quantity: number) => void;
  setQuantity: (key: string, quantity: number) => void;
  removeLine: (key: string) => void;
  clearCategory: (category: CatalogCategory) => void;
  clear: () => void;
}

function lineKey(itemId: string, selection: VariantSelection): string {
  const parts = Object.keys(selection)
    .sort()
    .map((name) => `${name}=${[...(selection[name] ?? [])].sort().join('|')}`);
  return `${itemId}::${parts.join(';')}`;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      addItem: (item, selection, quantity) =>
        set((state) => {
          const key = lineKey(item.id, selection);
          const existing = state.lines.find((l) => l.key === key);
          if (existing) {
            return {
              lines: state.lines.map((l) =>
                l.key === key ? { ...l, quantity: Math.min(50, l.quantity + quantity) } : l,
              ),
            };
          }
          const summary = item.variants.flatMap((v) => selection[v.name] ?? []).join(', ');
          const line: CartLine = {
            key,
            catalogItemId: item.id,
            category: item.category,
            name: item.name,
            quantity,
            unitPrice: calcUnitPrice(item, selection),
            selection,
            summary,
          };
          return { lines: [...state.lines, line] };
        }),
      setQuantity: (key, quantity) =>
        set((state) => ({
          lines:
            quantity <= 0
              ? state.lines.filter((l) => l.key !== key)
              : state.lines.map((l) => (l.key === key ? { ...l, quantity: Math.min(50, quantity) } : l)),
        })),
      removeLine: (key) => set((state) => ({ lines: state.lines.filter((l) => l.key !== key) })),
      clearCategory: (category) => set((state) => ({ lines: state.lines.filter((l) => l.category !== category) })),
      clear: () => set({ lines: [] }),
    }),
    { name: 'hotel-cart', storage: createJSONStorage(() => sessionStorage) },
  ),
);

export function cartSubtotal(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
}

export function toRequestItems(lines: CartLine[]): CreateRequestItem[] {
  return lines.map((l) => ({
    catalogItemId: l.catalogItemId,
    quantity: l.quantity,
    selectedVariants: Object.entries(l.selection)
      .filter(([, labels]) => labels.length > 0)
      .map(([variantName, optionLabels]) => ({ variantName, optionLabels })),
  }));
}
