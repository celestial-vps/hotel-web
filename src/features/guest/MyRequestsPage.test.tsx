import { describe, expect, it, vi } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { MyRequestsPage } from './MyRequestsPage';
import { requestApi } from '../../api/request.api';
import { useSocketStore } from '../../store/useSocketStore';
import { createFakeSocket, makeTicket } from '../../test/fixtures';

function setup() {
  const fake = createFakeSocket();
  useSocketStore.setState({ socket: fake.socket, connected: true });
  render(
    <MemoryRouter>
      <MyRequestsPage />
    </MemoryRouter>,
  );
  return fake;
}

describe('MyRequestsPage', () => {
  it('tombol Batalkan hanya untuk PENDING dan memanggil API cancel', async () => {
    vi.spyOn(requestApi, 'list').mockResolvedValue([
      makeTicket({ id: 'p', status: 'PENDING' }),
      makeTicket({ id: 'q', status: 'IN_PROGRESS', category: 'SPA' }),
    ]);
    const cancel = vi.spyOn(requestApi, 'cancel').mockResolvedValue(
      makeTicket({ id: 'p', status: 'CANCELLED', updatedAt: '2025-01-01T11:00:00Z' }),
    );
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    setup();
    const user = userEvent.setup();

    const buttons = await screen.findAllByRole('button', { name: /Batalkan/ });
    expect(buttons).toHaveLength(1);
    await user.click(buttons[0] as HTMLElement);

    expect(cancel).toHaveBeenCalledWith('p');
    expect(await screen.findByText('Dibatalkan')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Batalkan/ })).not.toBeInTheDocument();
  });

  it('tidak membatalkan bila konfirmasi ditolak', async () => {
    vi.spyOn(requestApi, 'list').mockResolvedValue([makeTicket({ id: 'p' })]);
    const cancel = vi.spyOn(requestApi, 'cancel');
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    setup();
    await userEvent.setup().click(await screen.findByRole('button', { name: /Batalkan/ }));
    expect(cancel).not.toHaveBeenCalled();
  });

  it('status & chat diperbarui real-time lewat ticket:updated', async () => {
    vi.spyOn(requestApi, 'list').mockResolvedValue([makeTicket({ id: 'p' })]);
    const fake = setup();
    const card = (await screen.findByText('Menunggu')).closest('article');
    if (!card) throw new Error('kartu tiket tidak ditemukan');

    act(() =>
      fake.emit(
        'ticket:updated',
        makeTicket({
          id: 'p',
          status: 'IN_PROGRESS',
          updatedAt: '2025-01-01T11:00:00Z',
          messages: [{ id: 'm', senderRole: 'STAFF', senderName: 'Rina', text: 'Segera', createdAt: '2025-01-01T11:00:00Z' }],
        }),
      ),
    );
    expect(within(card).getByText('Diproses')).toBeInTheDocument();
    expect(within(card).getByText('(1)')).toBeInTheDocument();
  });
});
