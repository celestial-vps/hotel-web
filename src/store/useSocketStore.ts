import { create } from 'zustand';
import { io } from 'socket.io-client';
import type { Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '../types/api.types';
import { API_BASE_URL } from '../api/axiosClient';
import { useAuthStore } from './useAuthStore';

export type HotelSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

interface SocketState {
  socket: HotelSocket | null;
  connected: boolean;
  /** Bertambah setiap kali (re)connect, dipakai halaman untuk refetch data yang mungkin terlewat. */
  connectionVersion: number;
  connect: (token: string) => void;
  disconnect: () => void;
}

const SOCKET_URL = (import.meta.env.VITE_SOCKET_URL || API_BASE_URL || window.location.origin).replace(/\/+$/, '');

/** Pesan error handshake dari server (node-hotel/src/socket/index.ts). */
export const SOCKET_UNAUTHORIZED = 'Unauthorized';

let currentToken: string | null = null;

export const useSocketStore = create<SocketState>()((set, get) => ({
  socket: null,
  connected: false,
  connectionVersion: 0,

  connect: (token) => {
    const existing = get().socket;
    if (existing && currentToken === token) return;
    existing?.disconnect();

    currentToken = token;
    const socket: HotelSocket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionDelayMax: 10000,
    });

    socket.on('connect', () => set((s) => ({ connected: true, connectionVersion: s.connectionVersion + 1 })));

    socket.on('disconnect', (reason) => {
      set({ connected: false });
      // Server memutus koneksi (token kedaluwarsa / tamu check-out). Socket.io tidak reconnect
      // otomatis untuk kasus ini; sambungkan lagi agar handshake memutuskan token masih sah atau tidak.
      if (reason === 'io server disconnect') socket.connect();
    });

    socket.on('connect_error', (err) => {
      set({ connected: false });
      // Handshake ditolak middleware server: tidak akan di-retry oleh Socket.io dan token tidak berlaku lagi.
      if (err.message === SOCKET_UNAUTHORIZED) {
        get().disconnect();
        useAuthStore.getState().logout();
      }
    });

    set({ socket, connected: false });
  },

  disconnect: () => {
    get().socket?.disconnect();
    currentToken = null;
    set({ socket: null, connected: false });
  },
}));
