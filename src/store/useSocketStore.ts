import { create } from 'zustand';
import { io } from 'socket.io-client';
import type { Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '../types/api.types';
import { API_BASE_URL } from '../api/axiosClient';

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
    socket.on('disconnect', () => set({ connected: false }));
    socket.on('connect_error', () => set({ connected: false }));

    set({ socket, connected: false });
  },

  disconnect: () => {
    get().socket?.disconnect();
    currentToken = null;
    set({ socket: null, connected: false });
  },
}));
