import { describe, expect, it } from 'vitest';
import { cartSubtotal, toRequestItems, useCartStore } from './useCartStore';
import { nasi } from '../test/fixtures';

const kopi = { ...nasi, id: 'c2', name: 'Kopi', basePrice: 20000, variants: [] };
const towel = { ...nasi, id: 'c3', name: 'Handuk', category: 'HOUSEKEEPING' as const, basePrice: 0, variants: [] };

describe('useCartStore', () => {
  it('menggabungkan item dengan kombinasi variant yang sama (urutan opsi tidak berpengaruh)', () => {
    const { addItem } = useCartStore.getState();
    addItem(nasi, { Pedas: ['Extra'], Topping: ['Telur', 'Udang'] }, 1);
    addItem(nasi, { Topping: ['Udang', 'Telur'], Pedas: ['Extra'] }, 2);
    addItem(nasi, { Pedas: ['Sedang'], Topping: [] }, 1);
    const { lines } = useCartStore.getState();
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatchObject({ quantity: 3, unitPrice: 72000, summary: 'Extra, Telur, Udang' });
    expect(cartSubtotal(lines)).toBe(72000 * 3 + 50000);
  });

  it('setQuantity 0 menghapus baris, maksimum 50', () => {
    const { addItem } = useCartStore.getState();
    addItem(kopi, {}, 1);
    const key = useCartStore.getState().lines[0]?.key ?? '';
    useCartStore.getState().setQuantity(key, 99);
    expect(useCartStore.getState().lines[0]?.quantity).toBe(50);
    useCartStore.getState().setQuantity(key, 0);
    expect(useCartStore.getState().lines).toHaveLength(0);
  });

  it('clearCategory hanya menghapus kategori tersebut', () => {
    const { addItem } = useCartStore.getState();
    addItem(kopi, {}, 1);
    addItem(towel, {}, 1);
    useCartStore.getState().clearCategory('IN_ROOM_DINING');
    expect(useCartStore.getState().lines.map((l) => l.name)).toEqual(['Handuk']);
  });

  it('toRequestItems sesuai kontrak POST /requests (variant kosong dibuang)', () => {
    useCartStore.getState().addItem(nasi, { Pedas: ['Extra'], Topping: [] }, 2);
    expect(toRequestItems(useCartStore.getState().lines)).toEqual([
      { catalogItemId: 'c1', quantity: 2, selectedVariants: [{ variantName: 'Pedas', optionLabels: ['Extra'] }] },
    ]);
  });

  it('disimpan di sessionStorage', () => {
    useCartStore.getState().addItem(kopi, {}, 1);
    expect(sessionStorage.getItem('hotel-cart')).toContain('Kopi');
  });
});
