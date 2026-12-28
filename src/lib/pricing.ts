import type { CatalogItem } from '../types/api.types';

/** Map variantName -> label opsi yang dipilih. Sama dengan aturan harga di backend. */
export type VariantSelection = Record<string, string[]>;

export function calcUnitPrice(item: CatalogItem, selection: VariantSelection): number {
  let total = item.basePrice;
  for (const variant of item.variants) {
    const labels = selection[variant.name] ?? [];
    for (const option of variant.options) {
      if (labels.includes(option.label)) total += option.priceDelta;
    }
  }
  return Math.max(0, total);
}

/** Mengembalikan pesan error per variant jika ada yang belum valid. */
export function validateSelection(item: CatalogItem, selection: VariantSelection): string[] {
  const errors: string[] = [];
  for (const variant of item.variants) {
    const count = (selection[variant.name] ?? []).length;
    if (variant.required && count === 0) errors.push(`Pilih ${variant.name}`);
    if (variant.type === 'SINGLE' && count > 1) errors.push(`${variant.name} hanya boleh satu pilihan`);
  }
  return errors;
}

export function defaultSelection(item: CatalogItem): VariantSelection {
  const selection: VariantSelection = {};
  for (const variant of item.variants) {
    const first = variant.options[0];
    selection[variant.name] = variant.type === 'SINGLE' && variant.required && first ? [first.label] : [];
  }
  return selection;
}
