import type { CatalogItem, GuestLoginResponse, StaffLoginResponse, Ticket } from '../types/api.types';
import type { HotelSocket } from '../store/useSocketStore';

export const hotel = { id: 'h1', name: 'The Grand Nusantara', slug: 'grand-nusantara', address: 'Bandung', wifi: { ssid: 'WIFI', password: 'pw' } };

export const guestLogin: GuestLoginResponse = {
  token: 'guest-token',
  hotel,
  room: { id: 'r1', hotelId: 'h1', roomNumber: '101', floor: 1, status: 'OCCUPIED', updatedAt: '2025-01-01T00:00:00Z' },
  session: { id: 's1', hotelId: 'h1', roomId: 'r1', guestName: 'Budi', checkInAt: '2025-01-01T00:00:00Z', checkOutAt: '2099-01-01T00:00:00Z', isActive: true },
};

export const staffLogin = (role: StaffLoginResponse['user']['role'] = 'STAFF'): StaffLoginResponse => ({
  token: 'staff-token',
  hotel,
  user: { id: 'u1', hotelId: 'h1', name: 'Rina', email: 'fnb@test.com', role, department: role === 'STAFF' ? 'FNB' : null },
});

export const nasi: CatalogItem = {
  id: 'c1',
  hotelId: 'h1',
  category: 'IN_ROOM_DINING',
  name: 'Nasi Goreng',
  description: 'Enak',
  basePrice: 50000,
  imageUrl: '',
  isAvailable: true,
  variants: [
    { name: 'Pedas', type: 'SINGLE', required: true, options: [{ label: 'Sedang', priceDelta: 0 }, { label: 'Extra', priceDelta: 2000 }] },
    { name: 'Topping', type: 'MULTI', required: false, options: [{ label: 'Telur', priceDelta: 5000 }, { label: 'Udang', priceDelta: 15000 }] },
  ],
  customAttributes: [],
  createdAt: '2025-01-01T00:00:00Z',
  updatedAt: '2025-01-01T00:00:00Z',
};

export function makeTicket(overrides: Partial<Ticket> = {}): Ticket {
  return {
    id: 't1',
    hotelId: 'h1',
    roomId: 'r1',
    roomNumber: '101',
    guestSessionId: 's1',
    guestName: 'Budi',
    category: 'IN_ROOM_DINING',
    department: 'FNB',
    items: [{ catalogItemId: 'c1', name: 'Nasi Goreng', quantity: 1, unitPrice: 50000, selectedVariants: [], subtotal: 50000 }],
    totalAmount: 50000,
    notes: '',
    status: 'PENDING',
    assignedTo: null,
    messages: [],
    completedAt: null,
    createdAt: '2025-01-01T10:00:00Z',
    updatedAt: '2025-01-01T10:00:00Z',
    ...overrides,
  };
}

type Handler = (ticket: Ticket) => void;

/** Socket palsu minimal: cukup untuk on/off dan memicu event dari test. */
export function createFakeSocket(): { socket: HotelSocket; emit: (event: 'ticket:created' | 'ticket:updated', t: Ticket) => void } {
  const handlers = new Map<string, Set<Handler>>();
  const fake = {
    on(event: string, handler: Handler) {
      if (!handlers.has(event)) handlers.set(event, new Set());
      handlers.get(event)?.add(handler);
      return fake;
    },
    off(event: string, handler: Handler) {
      handlers.get(event)?.delete(handler);
      return fake;
    },
  };
  return {
    socket: fake as unknown as HotelSocket,
    emit: (event, t) => handlers.get(event)?.forEach((h) => h(t)),
  };
}
