import { useEffect, useMemo, useState } from 'react';
import { BedDouble, RefreshCw } from 'lucide-react';
import { hotelApi } from '../../api/hotel.api';
import { errorMessage } from '../../api/axiosClient';
import { useApiQuery } from '../../hooks/useApiQuery';
import { ROOM_STATUSES } from '../../types/api.types';
import type { Room, RoomStatus } from '../../types/api.types';
import { ROOM_STATUS_LABEL, formatDateTime } from '../../lib/format';
import { Alert, Card, EmptyState, FilterTabs, IconButton, LoadingSpinner, PageHeader, SelectField, StatusBadge } from '../../components/ui';
import type { FilterTabOption } from '../../components/ui';

type StatusFilter = 'ALL' | RoomStatus;

/** Status kamar juga diubah oleh webhook PMS, jadi data dimuat ulang berkala. */
const REFRESH_MS = 30000;

const STATUS_OPTIONS = ROOM_STATUSES.map((s) => ({ value: s, label: ROOM_STATUS_LABEL[s] }));

export function RoomStatusPage() {
  const { data, setData, loading, error, reload } = useApiQuery(() => hotelApi.listRooms(), []);
  const rooms = useMemo(() => data ?? [], [data]);
  const [filter, setFilter] = useState<StatusFilter>('ALL');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const id = setInterval(() => void reload(), REFRESH_MS);
    return () => clearInterval(id);
  }, [reload]);

  const filterOptions = useMemo<FilterTabOption<StatusFilter>[]>(() => {
    const c: Record<StatusFilter, number> = { ALL: rooms.length, VACANT_CLEAN: 0, VACANT_DIRTY: 0, OCCUPIED: 0, OUT_OF_ORDER: 0 };
    for (const r of rooms) c[r.status] += 1;
    return (['ALL', ...ROOM_STATUSES] as StatusFilter[]).map((s) => ({
      value: s,
      label: s === 'ALL' ? 'Semua' : ROOM_STATUS_LABEL[s],
      count: c[s],
    }));
  }, [rooms]);

  const visible = filter === 'ALL' ? rooms : rooms.filter((r) => r.status === filter);

  const changeStatus = async (room: Room, status: RoomStatus) => {
    if (status === room.status) return;
    setBusyId(room.id);
    setActionError(null);
    try {
      const updated = await hotelApi.updateRoomStatus(room.id, status);
      setData((list) => (list ?? []).map((r) => (r.id === updated.id ? updated : r)));
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="p-6">
      <PageHeader
        title="Status Kamar"
        description="Pantau dan perbarui kondisi kamar"
        actions={<IconButton variant="secondary" icon={RefreshCw} label="Muat ulang" className="p-2" onClick={() => void reload()} />}
      />

      <div className="mb-4">
        <FilterTabs label="Filter status kamar" variant="pills" countStyle="inline" options={filterOptions} value={filter} onChange={setFilter} />
      </div>

      {(actionError ?? error) && <Alert className="mb-4">{actionError ?? error}</Alert>}

      {loading ? (
        <LoadingSpinner className="py-16" label="Memuat kamar..." />
      ) : visible.length === 0 ? (
        <Card>
          <EmptyState icon={BedDouble} title="Tidak ada kamar" />
        </Card>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
          {visible.map((room) => (
            <Card as="article" key={room.id} aria-label={`Kamar ${room.roomNumber}`}>
              <div className="mb-3 flex items-start justify-between">
                <div>
                  <p className="text-2xl font-bold">{room.roomNumber}</p>
                  <p className="text-xs text-slate-500">Lantai {room.floor}</p>
                </div>
                <StatusBadge kind="room" status={room.status} />
              </div>
              <SelectField
                label="Ubah status"
                value={room.status}
                options={STATUS_OPTIONS}
                disabled={busyId === room.id}
                onChange={(s) => void changeStatus(room, s)}
              />
              <p className="mt-2 text-[11px] text-slate-400">Diperbarui {formatDateTime(room.updatedAt)}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
