import { describe, expect, it, vi } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { LiveTicketBoardPage } from './LiveTicketBoardPage';
import { requestApi } from '../../api/request.api';
import { useAuthStore } from '../../store/useAuthStore';
import { useSocketStore } from '../../store/useSocketStore';
import { createFakeSocket, makeTicket, staffLogin } from '../../test/fixtures';

function column(title: string): HTMLElement {
  const heading = screen.getByRole('heading', { name: title });
  const section = heading.closest('section');
  if (!section) throw new Error(`kolom ${title} tidak ditemukan`);
  return section;
}

/** Render board dan tunggu sampai fetch awal selesai (kolom tampil). */
async function setup(role: 'STAFF' | 'HOTEL_ADMIN' = 'HOTEL_ADMIN') {
  useAuthStore.getState().setStaff(staffLogin(role));
  const fake = createFakeSocket();
  useSocketStore.setState({ socket: fake.socket, connected: true });
  render(
    <MemoryRouter>
      <LiveTicketBoardPage />
    </MemoryRouter>,
  );
  await screen.findByRole('heading', { name: 'Pending' });
  return fake;
}

describe('LiveTicketBoardPage', () => {
  it('menempatkan tiket di kolom sesuai status', async () => {
    vi.spyOn(requestApi, 'list').mockResolvedValue([
      makeTicket({ id: 'a', roomNumber: '101', status: 'PENDING' }),
      makeTicket({ id: 'b', roomNumber: '102', status: 'IN_PROGRESS' }),
      makeTicket({ id: 'c', roomNumber: '103', status: 'COMPLETED' }),
      makeTicket({ id: 'd', roomNumber: '104', status: 'CANCELLED' }),
    ]);
    await setup();

    expect(await within(column('Pending')).findByText('Kamar 101')).toBeInTheDocument();
    expect(within(column('In Progress')).getByText('Kamar 102')).toBeInTheDocument();
    expect(within(column('Completed')).getByText('Kamar 103')).toBeInTheDocument();
    expect(screen.queryByText('Kamar 104')).not.toBeInTheDocument();
  });

  it('ticket:created menambah tiket ke Pending; ticket:updated memindahkan kolom', async () => {
    vi.spyOn(requestApi, 'list').mockResolvedValue([]);
    const fake = await setup();
    
    act(() => fake.emit('ticket:created', makeTicket({ id: 'n', roomNumber: '105' })));
    expect(within(column('Pending')).getByText('Kamar 105')).toBeInTheDocument();

    act(() => fake.emit('ticket:updated', makeTicket({ id: 'n', roomNumber: '105', status: 'IN_PROGRESS', updatedAt: '2025-01-01T11:00:00Z' })));
    expect(within(column('In Progress')).getByText('Kamar 105')).toBeInTheDocument();
    expect(within(column('Pending')).queryByText('Kamar 105')).not.toBeInTheDocument();
  });

  it('mengabaikan event yang lebih lama dari data lokal', async () => {
    vi.spyOn(requestApi, 'list').mockResolvedValue([makeTicket({ id: 'x', status: 'IN_PROGRESS', updatedAt: '2025-01-01T12:00:00Z' })]);
    const fake = await setup();
    await within(column('In Progress')).findByText('Kamar 101');

    act(() => fake.emit('ticket:updated', makeTicket({ id: 'x', status: 'PENDING', updatedAt: '2025-01-01T11:00:00Z' })));
    expect(within(column('In Progress')).getByText('Kamar 101')).toBeInTheDocument();
  });

  it('filter departemen; default mengikuti departemen staf', async () => {
    vi.spyOn(requestApi, 'list').mockResolvedValue([
      makeTicket({ id: 'f', roomNumber: '101', department: 'FNB' }),
      makeTicket({ id: 'h', roomNumber: '102', department: 'HOUSEKEEPING', category: 'HOUSEKEEPING' }),
    ]);
    await setup('STAFF');
    const user = userEvent.setup();

    expect(await screen.findByText('Kamar 101')).toBeInTheDocument();
    expect(screen.queryByText('Kamar 102')).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /Semua/ }));
    expect(screen.getByText('Kamar 102')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /Housekeeping/ }));
    expect(screen.queryByText('Kamar 101')).not.toBeInTheDocument();
  });

  it('STAFF tidak melihat tombol aksi & chat baca-saja untuk tiket departemen lain', async () => {
    vi.spyOn(requestApi, 'list').mockResolvedValue([
      makeTicket({ id: 'f', roomNumber: '101', department: 'FNB' }),
      makeTicket({ id: 'h', roomNumber: '102', department: 'HOUSEKEEPING', category: 'HOUSEKEEPING' }),
    ]);
    await setup('STAFF');
    const user = userEvent.setup();
    await user.click(screen.getByRole('tab', { name: /Semua/ }));

    const fnbCard = screen.getByText('Kamar 101').closest('article') as HTMLElement;
    const hkCard = screen.getByText('Kamar 102').closest('article') as HTMLElement;
    expect(within(fnbCard).getByRole('button', { name: /Proses/ })).toBeInTheDocument();
    expect(within(hkCard).queryByRole('button', { name: /Proses/ })).not.toBeInTheDocument();
    expect(within(hkCard).getByText(/Ditangani Housekeeping/)).toBeInTheDocument();

    await user.click(within(hkCard).getByRole('button', { name: 'Chat kamar 102' }));
    expect(screen.getByLabelText('Pesan')).toBeDisabled();
    expect(screen.getByPlaceholderText('Hanya Housekeeping yang dapat membalas')).toBeInTheDocument();
  });

  it('tombol Proses memanggil PATCH status dan memindahkan tiket', async () => {
    vi.spyOn(requestApi, 'list').mockResolvedValue([makeTicket({ id: 'p' })]);
    const update = vi.spyOn(requestApi, 'updateStatus').mockResolvedValue(
      makeTicket({ id: 'p', status: 'IN_PROGRESS', updatedAt: '2025-01-01T11:00:00Z' }),
    );
    await setup();
    const user = userEvent.setup();

    await user.click(await within(column('Pending')).findByRole('button', { name: /Proses/ }));
    expect(update).toHaveBeenCalledWith('p', 'IN_PROGRESS');
    expect(within(column('In Progress')).getByText('Kamar 101')).toBeInTheDocument();
  });
});
