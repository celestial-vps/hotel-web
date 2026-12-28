import { useCallback, useEffect, useRef, useState } from 'react';
import { requestApi } from '../api/request.api';
import { errorMessage } from '../api/axiosClient';
import { useSocketStore } from '../store/useSocketStore';
import type { Ticket } from '../types/api.types';

interface Options {
  /** Dengarkan `ticket:created` (staf). Tamu hanya menerima `ticket:updated`. */
  listenCreated: boolean;
  onCreated?: (ticket: Ticket) => void;
}

function upsert(list: Ticket[], ticket: Ticket): Ticket[] {
  const index = list.findIndex((t) => t.id === ticket.id);
  if (index === -1) return [ticket, ...list];
  const current = list[index];
  // Abaikan event yang lebih lama dari data lokal.
  if (current && new Date(current.updatedAt) > new Date(ticket.updatedAt)) return list;
  const next = [...list];
  next[index] = ticket;
  return next;
}

/** Hasil fetch menjadi acuan daftar, tetapi versi lokal yang lebih baru (dari socket) dipertahankan. */
function mergeFetched(local: Ticket[], fetched: Ticket[]): Ticket[] {
  const byId = new Map(local.map((t) => [t.id, t]));
  return fetched.map((t) => {
    const mine = byId.get(t.id);
    return mine && new Date(mine.updatedAt) > new Date(t.updatedAt) ? mine : t;
  });
}

/** Interval refetch cadangan selama socket terputus. */
export const OFFLINE_POLL_MS = 30000;

export function useRealtimeTickets({ listenCreated, onCreated }: Options) {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const socket = useSocketStore((s) => s.socket);
  const connectionVersion = useSocketStore((s) => s.connectionVersion);
  const connected = useSocketStore((s) => s.connected);
  const onCreatedRef = useRef(onCreated);
  onCreatedRef.current = onCreated;

  const refresh = useCallback(async () => {
    try {
      const data = await requestApi.list({ limit: 200 });
      setTickets((local) => mergeFetched(local, data));
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch awal + refetch setiap reconnect agar event yang terlewat tetap tersinkron.
  useEffect(() => {
    void refresh();
  }, [refresh, connectionVersion]);

  // Cadangan saat real-time putus: data tetap bergerak walau tanpa socket.
  useEffect(() => {
    if (connected) return;
    const id = setInterval(() => void refresh(), OFFLINE_POLL_MS);
    return () => clearInterval(id);
  }, [connected, refresh]);

  useEffect(() => {
    if (!socket) return;
    const handleUpdated = (ticket: Ticket) => setTickets((list) => upsert(list, ticket));
    const handleCreated = (ticket: Ticket) => {
      setTickets((list) => upsert(list, ticket));
      onCreatedRef.current?.(ticket);
    };
    socket.on('ticket:updated', handleUpdated);
    if (listenCreated) socket.on('ticket:created', handleCreated);
    return () => {
      socket.off('ticket:updated', handleUpdated);
      socket.off('ticket:created', handleCreated);
    };
  }, [socket, listenCreated]);

  const applyLocal = useCallback((ticket: Ticket) => setTickets((list) => upsert(list, ticket)), []);

  return { tickets, loading, error, refresh, applyLocal };
}
