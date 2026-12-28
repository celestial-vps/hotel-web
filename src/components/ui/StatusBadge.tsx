import type { RoomStatus, TicketStatus } from '../../types/api.types';
import { ROOM_STATUS_LABEL, TICKET_STATUS_LABEL } from '../../lib/format';

const TICKET_STYLE: Record<TicketStatus, string> = {
  PENDING: 'bg-amber-100 text-amber-800 ring-amber-200',
  IN_PROGRESS: 'bg-sky-100 text-sky-800 ring-sky-200',
  COMPLETED: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
  CANCELLED: 'bg-slate-100 text-slate-600 ring-slate-200',
};

const ROOM_STYLE: Record<RoomStatus, string> = {
  VACANT_CLEAN: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
  VACANT_DIRTY: 'bg-amber-100 text-amber-800 ring-amber-200',
  OCCUPIED: 'bg-sky-100 text-sky-800 ring-sky-200',
  OUT_OF_ORDER: 'bg-rose-100 text-rose-800 ring-rose-200',
};

type Props = { kind?: 'ticket'; status: TicketStatus } | { kind: 'room'; status: RoomStatus };

export function StatusBadge(props: Props) {
  const [label, style] =
    props.kind === 'room'
      ? [ROOM_STATUS_LABEL[props.status], ROOM_STYLE[props.status]]
      : [TICKET_STATUS_LABEL[props.status], TICKET_STYLE[props.status]];

  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${style}`}>
      {label}
    </span>
  );
}
