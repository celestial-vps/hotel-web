import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ServiceCatalogPage } from './ServiceCatalogPage';
import { catalogApi } from '../../api/catalog.api';
import { requestApi } from '../../api/request.api';
import { useCartStore } from '../../store/useCartStore';
import { makeTicket, nasi } from '../../test/fixtures';

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/guest/services/in-room-dining']}>
      <Routes>
        <Route path="/guest/services/:category" element={<ServiceCatalogPage />} />
        <Route path="/guest/requests" element={<p>halaman requests</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ServiceCatalogPage', () => {
  it('pilih variant, hitung harga dengan priceDelta, tambah ke keranjang, lalu submit', async () => {
    const list = vi.spyOn(catalogApi, 'list').mockResolvedValue([nasi]);
    const create = vi.spyOn(requestApi, 'create').mockResolvedValue(makeTicket());
    const user = userEvent.setup();
    renderPage();

    expect(list).toHaveBeenCalledWith('IN_ROOM_DINING');
    await user.click(await screen.findByRole('button', { name: /Nasi Goreng/ }));

    const dialog = screen.getByRole('dialog', { name: 'Nasi Goreng' });
    // Default: Pedas = Sedang (wajib, SINGLE) -> Rp 50.000
    expect(within(dialog).getByRole('radio', { name: /Sedang/ })).toBeChecked();
    await user.click(within(dialog).getByRole('radio', { name: /Extra/ }));
    await user.click(within(dialog).getByRole('checkbox', { name: /Telur/ }));
    await user.click(within(dialog).getByRole('checkbox', { name: /Udang/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Tambah' }));
    // 50000 + 2000 + 5000 + 15000 = 72000, qty 2 = 144000
    const addButton = within(dialog).getByRole('button', { name: /Tambah\s*Rp/ });
    expect(addButton).toHaveTextContent('144.000');
    await user.click(addButton);

    expect(useCartStore.getState().lines).toHaveLength(1);
    const cartBar = screen.getByRole('button', { name: /2 item/ });
    expect(cartBar).toHaveTextContent('144.000');

    await user.click(cartBar);
    await user.type(screen.getByLabelText('Catatan'), 'tanpa bawang');
    await user.click(screen.getByRole('button', { name: 'Kirim Permintaan' }));

    await waitFor(() => expect(screen.getByText('halaman requests')).toBeInTheDocument());
    expect(create).toHaveBeenCalledWith({
      category: 'IN_ROOM_DINING',
      notes: 'tanpa bawang',
      items: [
        {
          catalogItemId: 'c1',
          quantity: 2,
          selectedVariants: [
            { variantName: 'Pedas', optionLabels: ['Extra'] },
            { variantName: 'Topping', optionLabels: ['Telur', 'Udang'] },
          ],
        },
      ],
    });
    expect(useCartStore.getState().lines).toHaveLength(0);
  });

  it('variant wajib yang dikosongkan mencegah tambah ke keranjang', async () => {
    const optionalSingle = {
      ...nasi,
      variants: [{ name: 'Saus', type: 'SINGLE' as const, required: true, options: [] }],
    };
    vi.spyOn(catalogApi, 'list').mockResolvedValue([optionalSingle]);
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: /Nasi Goreng/ }));
    await user.click(screen.getByRole('button', { name: /Tambah\s*Rp/ }));
    expect(screen.getByText('Pilih Saus')).toBeInTheDocument();
    expect(useCartStore.getState().lines).toHaveLength(0);
  });

  it('opsi SINGLE opsional bisa dikosongkan lagi dengan klik ulang', async () => {
    const kopi = {
      ...nasi,
      name: 'Kopi',
      basePrice: 20000,
      variants: [{ name: 'Gula', type: 'SINGLE' as const, required: false, options: [{ label: 'Gula Aren', priceDelta: 3000 }] }],
    };
    vi.spyOn(catalogApi, 'list').mockResolvedValue([kopi]);
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: /Kopi/ }));
    const radio = screen.getByRole('radio', { name: /Gula Aren/ });
    await user.click(radio);
    expect(radio).toBeChecked();
    expect(screen.getByRole('button', { name: /Tambah\s*Rp/ })).toHaveTextContent('23.000');
    await user.click(radio);
    expect(radio).not.toBeChecked();
    expect(screen.getByRole('button', { name: /Tambah\s*Rp/ })).toHaveTextContent('20.000');
  });

  it('menampilkan error server saat submit gagal dan keranjang tetap ada', async () => {
    vi.spyOn(catalogApi, 'list').mockResolvedValue([{ ...nasi, variants: [] }]);
    vi.spyOn(requestApi, 'create').mockRejectedValue(new Error('Sesi tamu sudah berakhir'));
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: /Nasi Goreng/ }));
    await user.click(screen.getByRole('button', { name: /Tambah\s*Rp/ }));
    await user.click(screen.getByRole('button', { name: /1 item/ }));
    await user.click(screen.getByRole('button', { name: 'Kirim Permintaan' }));

    expect(await screen.findByText('Sesi tamu sudah berakhir')).toBeInTheDocument();
    expect(useCartStore.getState().lines).toHaveLength(1);
  });
});
