import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { GuestLoginResponse, GuestSession, Hotel, Room, StaffLoginResponse, StaffUser } from '../types/api.types';

export interface GuestAuth {
  kind: 'guest';
  session: GuestSession;
  room: Room;
  hotel: Hotel;
}

export interface StaffAuth {
  kind: 'staff';
  user: StaffUser;
  hotel: Hotel;
}

interface AuthState {
  token: string | null;
  auth: GuestAuth | StaffAuth | null;
  setGuest: (res: GuestLoginResponse) => void;
  setStaff: (res: StaffLoginResponse) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      auth: null,
      setGuest: (res) =>
        set({ token: res.token, auth: { kind: 'guest', session: res.session, room: res.room, hotel: res.hotel } }),
      setStaff: (res) => set({ token: res.token, auth: { kind: 'staff', user: res.user, hotel: res.hotel } }),
      logout: () => set({ token: null, auth: null }),
    }),
    {
      name: 'hotel-auth',
      storage: createJSONStorage(() => sessionStorage),
      partialize: (s) => ({ token: s.token, auth: s.auth }),
    },
  ),
);

export function useGuestAuth(): GuestAuth | null {
  return useAuthStore((s) => (s.auth?.kind === 'guest' ? s.auth : null));
}

export function useStaffAuth(): StaffAuth | null {
  return useAuthStore((s) => (s.auth?.kind === 'staff' ? s.auth : null));
}
