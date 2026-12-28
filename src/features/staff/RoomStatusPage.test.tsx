import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RoomStatusPage } from './RoomStatusPage';
import { hotelApi } from '../../api/hotel.api';
import type { Room } from '../../types/api.types';

const room = (roomNumber: string, status: Room['status']): Room => ({
  id: `r${roomNumber}`,
  hotelId: 'h1',
  roomNumber,
  floor: 1,
  status,
  updatedAt: '2025-01-01T10:00:00Z',
});

describe('RoomStatusPage', () => {
  it('menampilkan kamar, filter status, dan mengubah status', async () => {
    vi.spyOn(hotelApi, 'listRooms').mockResolvedValue([room('101', 'OCCUPIED'), room('102', 'VACANT_DIRTY')]);
    const update = vi.spyOn(hotelApi, 'updateRoomStatus').mockResolvedValue(room('102', 'VACANT_CLEAN'));
    const user = userEvent.setup();
    render(<RoomStatusPage />);

    const card102 = await screen.findByRole('article', { name: 'Kamar 102' });
    expect(screen.getByRole('article', { name: 'Kamar 101' })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /Kosong Kotor \(1\)/ }));
    expect(screen.queryByRole('article', { name: 'Kamar 101' })).not.toBeInTheDocument();

    await user.selectOptions(within(card102).getByLabelText('Ubah status'), 'VACANT_CLEAN');
    expect(update).toHaveBeenCalledWith('r102', 'VACANT_CLEAN');
    // Kamar pindah status sehingga keluar dari filter "Kosong Kotor"
    expect(await screen.findByText('Tidak ada kamar')).toBeInTheDocument();
  });

  it('menampilkan error dari server', async () => {
    vi.spyOn(hotelApi, 'listRooms').mockResolvedValue([room('101', 'OCCUPIED')]);
    vi.spyOn(hotelApi, 'updateRoomStatus').mockRejectedValue(new Error('Kamar tidak ditemukan'));
    const user = userEvent.setup();
    render(<RoomStatusPage />);

    await user.selectOptions(await screen.findByLabelText('Ubah status'), 'OUT_OF_ORDER');
    expect(await screen.findByText('Kamar tidak ditemukan')).toBeInTheDocument();
  });
});
