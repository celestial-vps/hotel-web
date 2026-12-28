import { useCallback, useEffect, useMemo, useState } from 'react';
import { BedDouble, RefreshCw } from 'lucide-react';
import { hotelApi } from '../../api/hotel.api';
import { errorMessage } from '../../api/axiosClient';
import { ROOM_STATUSES } from '../../types/api.types';
import type { Room, RoomStatus } from '../../types/api.types';
import { ROOM_STATUS_LABEL, formatDateTime } from '../../lib/format';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { EmptyState } from '../../components/ui/EmptyState';

type StatusFilter = 'ALL' | RoomStatus;

/** Status kamar juga diubah oleh webhook PMS, jadi data dimuat ulang berkala. */
const REFRESH_MS = 30000;

export function RoomStatusPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<StatusFilter>('ALL');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setRooms(await hotelApi.listRooms());
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const id = setInterval(() => void load(), REFRESH_MS);
    return () => clearInterval(id);
  }, [load]);

  const counts = useMemo(() => {
    const c: Record<StatusFilter, number> = { ALL: rooms.length, VACANT_CLEAN: 0, VACANT_DIRTY: 0, OCCUPIED: 0, OUT_OF_ORDER: 0 };
    for (const r of rooms) c[r.status] += 1;
    return c;
  }, [rooms]);

  const visible = filter === 'ALL' ? rooms : rooms.filter((r) => r.status === filter);

  const changeStatus = async (room: Room, status: RoomStatus) => {
    if (status === room.status) return;
    setBusyId(room.id);
    setError(null);
    try {
      const updated = await hotelApi.updateRoomStatus(room.id, status);
      setRooms((list) => list.map((r) => (r.id === updated.id ? updated : r)));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="p-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Status Kamar</h1>
          <p className="text-sm text-slate-500">Pantau dan perbarui kondisi kamar</p>
        </div>
        <button type="button" onClick={() => void load()} className="btn-secondary px-3" aria-label="Muat ulang">
          <RefreshCw className="h-4 w-4" />
        </button>
      </header>

      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Filter status kamar">
        {(['ALL', ...ROOM_STATUSES] as StatusFilter[]).map((s) => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={filter === s}
            onClick={() => setFilter(s)}
            className={`rounded-full px-3 py-1.5 text-sm font-medium ${
              filter === s ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
            }`}
          >
            {s === 'ALL' ? 'Semua' : ROOM_STATUS_LABEL[s]} ({counts[s]})
          </button>
        ))}
      </div>

      {error && <div className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

      {loading ? (
        <LoadingSpinner className="py-16" label="Memuat kamar..." />
      ) : visible.length === 0 ? (
        <div className="card">
          <EmptyState icon={BedDouble} title="Tidak ada kamar" />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
          {visible.map((room) => (
            <article key={room.id} className="card p-4" aria-label={`Kamar ${room.roomNumber}`}>
              <div className="mb-3 flex items-start justify-between">
                <div>
                  <p className="text-2xl font-bold">{room.roomNumber}</p>
                  <p className="text-xs text-slate-500">Lantai {room.floor}</p>
                </div>
                <StatusBadge kind="room" status={room.status} />
              </div>
              <label className="label" htmlFor={`status-${room.id}`}>Ubah status</label>
              <select
                id={`status-${room.id}`}
                className="input"
                value={room.status}
                disabled={busyId === room.id}
                onChange={(e) => void changeStatus(room, e.target.value as RoomStatus)}
              >
                {ROOM_STATUSES.map((s) => (
                  <option key={s} value={s}>{ROOM_STATUS_LABEL[s]}</option>
                ))}
              </select>
              <p className="mt-2 text-[11px] text-slate-400">Diperbarui {formatDateTime(room.updatedAt)}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
