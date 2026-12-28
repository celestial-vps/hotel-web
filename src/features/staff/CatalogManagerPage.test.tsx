import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CatalogManagerPage } from './CatalogManagerPage';
import { catalogApi } from '../../api/catalog.api';
import { nasi } from '../../test/fixtures';

describe('CatalogManagerPage', () => {
  it('edit item: form terisi data lama dan PATCH dikirim', async () => {
    vi.spyOn(catalogApi, 'list').mockResolvedValue([nasi]);
    const update = vi.spyOn(catalogApi, 'update').mockResolvedValue({ ...nasi, name: 'Nasi Goreng Spesial', basePrice: 60000 });
    const user = userEvent.setup();
    render(<CatalogManagerPage />);

    await user.click(await screen.findByRole('button', { name: 'Edit Nasi Goreng' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit: Nasi Goreng' });
    const nameInput = within(dialog).getByLabelText('Nama');
    expect(nameInput).toHaveValue('Nasi Goreng');
    expect(within(dialog).getByDisplayValue('Pedas')).toBeInTheDocument();
    expect(within(dialog).getByDisplayValue('Udang')).toBeInTheDocument();

    await user.clear(nameInput);
    await user.type(nameInput, 'Nasi Goreng Spesial');
    const price = within(dialog).getByLabelText('Harga Dasar (IDR)');
    await user.clear(price);
    await user.type(price, '60000');
    await user.click(within(dialog).getByRole('button', { name: 'Simpan' }));

    expect(update).toHaveBeenCalledWith(
      'c1',
      expect.objectContaining({
        name: 'Nasi Goreng Spesial',
        basePrice: 60000,
        variants: nasi.variants,
      }),
    );
    expect(await screen.findByText('Nasi Goreng Spesial')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('harga & priceDelta bukan kelipatan 1000 tetap bisa disimpan', async () => {
    vi.spyOn(catalogApi, 'list').mockResolvedValue([]);
    const create = vi.spyOn(catalogApi, 'create').mockResolvedValue({ ...nasi, id: 'n2', name: 'Air Mineral', basePrice: 12500 });
    const user = userEvent.setup();
    render(<CatalogManagerPage />);

    await user.click(await screen.findByRole('button', { name: /Tambah Item/ }));
    const dialog = screen.getByRole('dialog', { name: 'Tambah Item Katalog' });
    await user.type(within(dialog).getByLabelText('Nama'), 'Air Mineral');
    const price = within(dialog).getByLabelText('Harga Dasar (IDR)');
    await user.clear(price);
    await user.type(price, '12500');

    await user.click(within(dialog).getByRole('button', { name: 'Variant' }));
    await user.type(within(dialog).getByLabelText('Nama variant 1'), 'Ukuran');
    await user.type(within(dialog).getByLabelText('Label opsi'), 'Besar');
    const delta = within(dialog).getByLabelText('Selisih harga');
    await user.clear(delta);
    await user.type(delta, '2500');
    await user.click(within(dialog).getByRole('button', { name: 'Simpan' }));
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        basePrice: 12500,
        variants: [{ name: 'Ukuran', type: 'SINGLE', required: false, options: [{ label: 'Besar', priceDelta: 2500 }] }],
      }),
    );
  });

  it('toggle ketersediaan mengirim PATCH isAvailable', async () => {
    vi.spyOn(catalogApi, 'list').mockResolvedValue([nasi]);
    const update = vi.spyOn(catalogApi, 'update').mockResolvedValue({ ...nasi, isAvailable: false });
    const user = userEvent.setup();
    render(<CatalogManagerPage />);

    const toggle = await screen.findByRole('switch', { name: 'Ketersediaan Nasi Goreng' });
    await user.click(toggle);
    expect(update).toHaveBeenCalledWith('c1', { isAvailable: false });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
  });

  it('tambah item baru memanggil create', async () => {
    vi.spyOn(catalogApi, 'list').mockResolvedValue([]);
    const create = vi.spyOn(catalogApi, 'create').mockResolvedValue({ ...nasi, id: 'new', name: 'Teh' });
    const user = userEvent.setup();
    render(<CatalogManagerPage />);

    await user.click(await screen.findByRole('button', { name: /Tambah Item/ }));
    const dialog = screen.getByRole('dialog', { name: 'Tambah Item Katalog' });
    await user.type(within(dialog).getByLabelText('Nama'), 'Teh');
    await user.click(within(dialog).getByRole('button', { name: 'Simpan' }));

    expect(create).toHaveBeenCalledWith(expect.objectContaining({ name: 'Teh', category: 'IN_ROOM_DINING', variants: [] }));
    expect(await screen.findByText('Teh')).toBeInTheDocument();
  });
});
