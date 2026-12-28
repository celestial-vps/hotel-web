import { useCallback, useEffect, useMemo, useState } from 'react';
import { BellRing, CheckCircle2, MessageCircle, Play, RefreshCw, RotateCcw, XCircle } from 'lucide-react';
import { useRealtimeTickets } from '../../hooks/useRealtimeTickets';
import { requestApi } from '../../api/request.api';
import { errorMessage } from '../../api/axiosClient';
import { useStaffAuth } from '../../store/useAuthStore';
import { DEPARTMENTS } from '../../types/api.types';
import type { Department, Ticket, TicketStatus } from '../../types/api.types';
import { CATEGORY_LABEL, DEPARTMENT_LABEL, formatPrice, timeAgo } from '../../lib/format';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';
import { ChatPanel } from '../../components/ChatPanel';

type DeptFilter = 'ALL' | Department;

const COLUMNS: { status: TicketStatus; title: string; accent: string }[] = [
  { status: 'PENDING', title: 'Pending', accent: 'border-t-amber-400' },
  { status: 'IN_PROGRESS', title: 'In Progress', accent: 'border-t-sky-400' },
  { status: 'COMPLETED', title: 'Completed', accent: 'border-t-emerald-400' },
];

interface Action {
  to: TicketStatus;
  label: string;
  icon: typeof Play;
  className: string;
}

const ACTIONS: Record<TicketStatus, Action[]> = {
  PENDING: [
    { to: 'IN_PROGRESS', label: 'Proses', icon: Play, className: 'btn-primary' },
    { to: 'CANCELLED', label: 'Batalkan', icon: XCircle, className: 'btn-secondary text-rose-600' },
  ],
  IN_PROGRESS: [
    { to: 'COMPLETED', label: 'Selesai', icon: CheckCircle2, className: 'btn-primary bg-emerald-600 hover:bg-emerald-500' },
    { to: 'PENDING', label: 'Kembalikan', icon: RotateCcw, className: 'btn-secondary' },
  ],
  COMPLETED: [],
  CANCELLED: [],
};

/** Bunyi notifikasi singkat via Web Audio (tanpa file aset). */
function playChime(): void {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
    osc.onended = () => void ctx.close();
  } catch {
    // Browser memblokir audio sebelum ada interaksi pengguna.
  }
}

export function LiveTicketBoardPage() {
  const staff = useStaffAuth();
  const [filter, setFilter] = useState<DeptFilter>(staff?.user.department ?? 'ALL');
  const [freshIds, setFreshIds] = useState<Set<string>>(new Set());
  const [chatId, setChatId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());

  const onCreated = useCallback((ticket: Ticket) => {
    setFreshIds((s) => new Set(s).add(ticket.id));
    playChime();
    setTimeout(() => {
      setFreshIds((s) => {
        const next = new Set(s);
        next.delete(ticket.id);
        return next;
      });
    }, 4000);
  }, []);

  const { tickets, loading, error, refresh, applyLocal } = useRealtimeTickets({ listenCreated: true, onCreated });

  // Perbarui label "x menit lalu".
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const visible = useMemo(
    () => (filter === 'ALL' ? tickets : tickets.filter((t) => t.department === filter)),
    [tickets, filter],
  );

  const grouped = useMemo(() => {
    const map: Record<TicketStatus, Ticket[]> = { PENDING: [], IN_PROGRESS: [], COMPLETED: [], CANCELLED: [] };
    for (const t of visible) map[t.status].push(t);
    // Pending: terlama di atas (FIFO). Lainnya: terbaru di atas.
    map.PENDING.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    map.IN_PROGRESS.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    map.COMPLETED.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return map;
  }, [visible]);

  const countByDept = useMemo(() => {
    const counts: Record<DeptFilter, number> = { ALL: 0, HOUSEKEEPING: 0, FNB: 0, FRONT_OFFICE: 0, SPA: 0 };
    for (const t of tickets) {
      if (t.status === 'PENDING') {
        counts.ALL += 1;
        counts[t.department] += 1;
      }
    }
    return counts;
  }, [tickets]);

  const changeStatus = async (ticket: Ticket, status: TicketStatus) => {
    setBusyId(ticket.id);
    setActionError(null);
    try {
      applyLocal(await requestApi.updateStatus(ticket.id, status));
    } catch (err) {
      setActionError(errorMessage(err));
      void refresh();
    } finally {
      setBusyId(null);
    }
  };

  const chatTicket = tickets.find((t) => t.id === chatId) ?? null;

  return (
    <div className="flex h-screen flex-col p-6">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Live Ticket Board</h1>
          <p className="text-sm text-slate-500">Permintaan tamu masuk secara real-time</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-slate-200 bg-white p-1" role="tablist" aria-label="Filter departemen">
            {(['ALL', ...DEPARTMENTS] as DeptFilter[]).map((d) => (
              <button
                key={d}
                type="button"
                role="tab"
                aria-selected={filter === d}
                onClick={() => setFilter(d)}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  filter === d ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {d === 'ALL' ? 'Semua' : DEPARTMENT_LABEL[d]}
                {countByDept[d] > 0 && (
                  <span className={`rounded-full px-1.5 text-xs ${filter === d ? 'bg-white/20' : 'bg-amber-100 text-amber-800'}`}>
                    {countByDept[d]}
                  </span>
                )}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => void refresh()} className="btn-secondary px-3" aria-label="Muat ulang">
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </header>

      {(error || actionError) && (
        <div className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{actionError ?? error}</div>
      )}

      {loading ? (
        <LoadingSpinner className="flex-1" label="Memuat tiket..." />
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-3 gap-4">
          {COLUMNS.map((col) => (
            <section key={col.status} className={`flex min-h-0 flex-col rounded-xl border-t-4 bg-slate-200/60 ${col.accent}`}>
              <div className="flex items-center justify-between px-4 py-3">
                <h2 className="font-semibold">{col.title}</h2>
                <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-600">
                  {grouped[col.status].length}
                </span>
              </div>
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 pb-3">
                {grouped[col.status].length === 0 && <EmptyState title="Tidak ada tiket" />}
                {grouped[col.status].map((ticket) => (
                  <TicketCard
                    key={ticket.id}
                    ticket={ticket}
                    now={now}
                    fresh={freshIds.has(ticket.id)}
                    busy={busyId === ticket.id}
                    onAction={(to) => void changeStatus(ticket, to)}
                    onChat={() => setChatId(ticket.id)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {chatTicket && (
        <Modal
          open
          variant="drawer"
          widthClass="max-w-md"
          title={`Kamar ${chatTicket.roomNumber} · ${chatTicket.guestName}`}
          onClose={() => setChatId(null)}
        >
          <div className="flex h-full flex-col">
            <div className="border-b border-slate-200 bg-white px-4 py-2 text-sm text-slate-600">
              <div className="flex items-center justify-between">
                <span>{CATEGORY_LABEL[chatTicket.category]} · #{chatTicket.id.slice(-6).toUpperCase()}</span>
                <StatusBadge status={chatTicket.status} />
              </div>
            </div>
            <ChatPanel ticket={chatTicket} viewer="STAFF" onSent={applyLocal} />
          </div>
        </Modal>
      )}
    </div>
  );
}

interface CardProps {
  ticket: Ticket;
  now: number;
  fresh: boolean;
  busy: boolean;
  onAction: (to: TicketStatus) => void;
  onChat: () => void;
}

function TicketCard({ ticket, now, fresh, busy, onAction, onChat }: CardProps) {
  const lastMessage = ticket.messages[ticket.messages.length - 1];
  const awaitingReply = lastMessage?.senderRole === 'GUEST';

  return (
    <article className={`card p-3 ${fresh ? 'animate-flash ring-2 ring-amber-400' : ''}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 font-semibold">
            {fresh && <BellRing className="h-4 w-4 text-amber-500" />}
            Kamar {ticket.roomNumber}
          </p>
          <p className="text-xs text-slate-500">{ticket.guestName}</p>
        </div>
        <div className="text-right">
          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">
            {DEPARTMENT_LABEL[ticket.department]}
          </span>
          <p className="mt-1 text-[11px] text-slate-400">{timeAgo(ticket.createdAt, now)}</p>
        </div>
      </div>

      <ul className="mt-2 space-y-0.5 text-sm">
        {ticket.items.map((item, i) => (
          <li key={`${item.catalogItemId}-${i}`}>
            <span className="font-medium">{item.quantity}×</span> {item.name}
            {item.selectedVariants.length > 0 && (
              <span className="text-xs text-slate-500"> ({item.selectedVariants.map((v) => v.optionLabel).join(', ')})</span>
            )}
          </li>
        ))}
      </ul>
      {ticket.notes && <p className="mt-2 rounded bg-amber-50 px-2 py-1 text-xs text-amber-900">📝 {ticket.notes}</p>}
      {ticket.totalAmount > 0 && <p className="mt-1 text-xs font-semibold text-slate-600">{formatPrice(ticket.totalAmount)}</p>}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {ACTIONS[ticket.status].map((action) => (
          <button
            key={action.to}
            type="button"
            disabled={busy}
            onClick={() => onAction(action.to)}
            className={`${action.className} px-2.5 py-1 text-xs`}
          >
            <action.icon className="h-3.5 w-3.5" /> {action.label}
          </button>
        ))}
        <button type="button" onClick={onChat} className="btn-secondary relative ml-auto px-2.5 py-1 text-xs">
          <MessageCircle className="h-3.5 w-3.5" /> {ticket.messages.length}
          {awaitingReply && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-rose-500" />}
        </button>
      </div>
    </article>
  );
}
