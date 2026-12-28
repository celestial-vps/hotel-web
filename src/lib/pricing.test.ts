import { describe, expect, it } from 'vitest';
import { calcUnitPrice, defaultSelection, validateSelection } from './pricing';
import { nasi } from '../test/fixtures';

describe('pricing', () => {
  it('menjumlahkan basePrice dengan priceDelta semua opsi terpilih', () => {
    expect(calcUnitPrice(nasi, { Pedas: ['Extra'], Topping: ['Telur', 'Udang'] })).toBe(72000);
    expect(calcUnitPrice(nasi, { Pedas: ['Sedang'] })).toBe(50000);
  });

  it('tidak pernah negatif', () => {
    const discounted = { ...nasi, basePrice: 1000, variants: [{ name: 'Promo', type: 'SINGLE' as const, required: false, options: [{ label: 'X', priceDelta: -5000 }] }] };
    expect(calcUnitPrice(discounted, { Promo: ['X'] })).toBe(0);
  });

  it('default memilih opsi pertama hanya untuk SINGLE wajib', () => {
    expect(defaultSelection(nasi)).toEqual({ Pedas: ['Sedang'], Topping: [] });
  });

  it('validasi variant wajib & SINGLE', () => {
    expect(validateSelection(nasi, { Pedas: [], Topping: [] })).toEqual(['Pilih Pedas']);
    expect(validateSelection(nasi, { Pedas: ['Sedang', 'Extra'] })).toEqual(['Pedas hanya boleh satu pilihan']);
    expect(validateSelection(nasi, { Pedas: ['Sedang'], Topping: ['Telur', 'Udang'] })).toEqual([]);
  });
});
