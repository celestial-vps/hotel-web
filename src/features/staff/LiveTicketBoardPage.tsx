import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BellRing, CheckCircle2, Lock, MessageCircle, Play, RefreshCw, RotateCcw, XCircle } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useRealtimeTickets } from '../../hooks/useRealtimeTickets';
import { requestApi } from '../../api/request.api';
import { errorMessage } from '../../api/axiosClient';
import { useStaffAuth } from '../../store/useAuthStore';
import { DEPARTMENTS } from '../../types/api.types';
import type { Department, StaffUser, Ticket, TicketStatus } from '../../types/api.types';
import { CATEGORY_LABEL, DEPARTMENT_LABEL, formatPrice, timeAgo } from '../../lib/format';
import { canActOnTicket } from '../../lib/permissions';
import { cn } from '../../lib/cn';
import { ChatPanel } from '../../components/ChatPanel';
import { TicketItemList } from '../../components/TicketItemList';
import { Alert, Button, Card, EmptyState, FilterTabs, IconButton, LoadingSpinner, Modal, PageHeader, StatusBadge } from '../../components/ui';
import type { ButtonVariant, FilterTabOption } from '../../components/ui';

type DeptFilter = 'ALL' | Department;

const COLUMNS: { status: TicketStatus; title: string; accent: string }[] = [
  { status: 'PENDING', title: 'Pending', accent: 'border-t-amber-400' },
  { status: 'IN_PROGRESS', title: 'In Progress', accent: 'border-t-sky-400' },
  { status: 'COMPLETED', title: 'Completed', accent: 'border-t-emerald-400' },
];

interface Action {
  to: TicketStatus;
  label: string;
  icon: LucideIcon;
  variant: ButtonVariant;
}

const ACTIONS: Record<TicketStatus, Action[]> = {
  PENDING: [
    { to: 'IN_PROGRESS', label: 'Proses', icon: Play, variant: 'primary' },
    { to: 'CANCELLED', label: 'Batalkan', icon: XCircle, variant: 'danger-outline' },
  ],
  IN_PROGRESS: [
    { to: 'COMPLETED', label: 'Selesai', icon: CheckCircle2, variant: 'success' },
    { to: 'PENDING', label: 'Kembalikan', icon: RotateCcw, variant: 'secondary' },
  ],
  COMPLETED: [],
  CANCELLED: [],
};

const FRESH_HIGHLIGHT_MS = 4000;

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
  const user = staff?.user ?? null;
  const [filter, setFilter] = useState<DeptFilter>(user?.department ?? 'ALL');
  const [freshIds, setFreshIds] = useState<Set<string>>(new Set());
  const [chatId, setChatId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  const timers = useRef<number[]>([]);

  const onCreated = useCallback((ticket: Ticket) => {
    setFreshIds((s) => new Set(s).add(ticket.id));
    playChime();
    const id = window.setTimeout(() => {
      setFreshIds((s) => {
        const next = new Set(s);
        next.delete(ticket.id);
        return next;
      });
    }, FRESH_HIGHLIGHT_MS);
    timers.current.push(id);
  }, []);

  const { tickets, loading, error, refresh, applyLocal } = useRealtimeTickets({ listenCreated: true, onCreated });

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => {
      clearInterval(id);
      timers.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const visible = useMemo(() => (filter === 'ALL' ? tickets : tickets.filter((t) => t.department === filter)), [tickets, filter]);

  const grouped = useMemo(() => {
    const map: Record<TicketStatus, Ticket[]> = { PENDING: [], IN_PROGRESS: [], COMPLETED: [], CANCELLED: [] };
    for (const t of visible) map[t.status].push(t);
    // Pending: terlama di atas (FIFO). Lainnya: terbaru di atas.
    map.PENDING.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    map.IN_PROGRESS.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    map.COMPLETED.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return map;
  }, [visible]);

  const filterOptions = useMemo<FilterTabOption<DeptFilter>[]>(() => {
    const pending: Record<DeptFilter, number> = { ALL: 0, HOUSEKEEPING: 0, FNB: 0, FRONT_OFFICE: 0, SPA: 0 };
    for (const t of tickets) {
      if (t.status !== 'PENDING') continue;
      pending.ALL += 1;
      pending[t.department] += 1;
    }
    return (['ALL', ...DEPARTMENTS] as DeptFilter[]).map((d) => ({
      value: d,
      label: d === 'ALL' ? 'Semua' : DEPARTMENT_LABEL[d],
      count: pending[d],
    }));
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
  const showBoard = !loading && !(error && tickets.length === 0);

  return (
    <div className="flex h-screen flex-col p-6">
      <PageHeader
        title="Live Ticket Board"
        description="Permintaan tamu masuk secara real-time"
        actions={
          <>
            <FilterTabs label="Filter departemen" options={filterOptions} value={filter} onChange={setFilter} />
            <IconButton variant="secondary" icon={RefreshCw} label="Muat ulang" className="p-2" onClick={() => void refresh()} />
          </>
        }
      />

      {(error || actionError) && <Alert className="mb-4">{actionError ?? error}</Alert>}

      {loading && <LoadingSpinner className="flex-1" label="Memuat tiket..." />}
      {!loading && !showBoard && (
        <EmptyState title="Gagal memuat tiket" action={<Button variant="secondary" onClick={() => void refresh()}>Coba lagi</Button>} />
      )}

      {showBoard && (
        <div className="grid min-h-0 flex-1 grid-cols-3 gap-4">
          {COLUMNS.map((col) => (
            <section key={col.status} className={cn('flex min-h-0 flex-col rounded-xl border-t-4 bg-slate-200/60', col.accent)}>
              <div className="flex items-center justify-between px-4 py-3">
                <h2 className="font-semibold">{col.title}</h2>
                <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-600">{grouped[col.status].length}</span>
              </div>
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 pb-3">
                {grouped[col.status].length === 0 && <EmptyState title="Tidak ada tiket" />}
                {grouped[col.status].map((ticket) => (
                  <BoardTicketCard
                    key={ticket.id}
                    ticket={ticket}
                    user={user}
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
        <Modal open variant="drawer" widthClass="max-w-md" title={`Kamar ${chatTicket.roomNumber} · ${chatTicket.guestName}`} onClose={() => setChatId(null)}>
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2 text-sm text-slate-600">
              <span>
                {CATEGORY_LABEL[chatTicket.category]} · #{chatTicket.id.slice(-6).toUpperCase()}
              </span>
              <StatusBadge status={chatTicket.status} />
            </div>
            <ChatPanel
              ticket={chatTicket}
              viewer="STAFF"
              onSent={applyLocal}
              disabledReason={user && !canActOnTicket(user, chatTicket.department) ? `Hanya ${DEPARTMENT_LABEL[chatTicket.department]} yang dapat membalas` : undefined}
            />
          </div>
        </Modal>
      )}
    </div>
  );
}

interface CardProps {
  ticket: Ticket;
  user: StaffUser | null;
  now: number;
  fresh: boolean;
  busy: boolean;
  onAction: (to: TicketStatus) => void;
  onChat: () => void;
}

function BoardTicketCard({ ticket, user, now, fresh, busy, onAction, onChat }: CardProps) {
  const awaitingReply = ticket.messages[ticket.messages.length - 1]?.senderRole === 'GUEST';
  const canAct = user ? canActOnTicket(user, ticket.department) : false;

  return (
    <Card as="article" padding="sm" className={cn(fresh && 'animate-flash ring-2 ring-amber-400')}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 font-semibold">
            {fresh && <BellRing className="h-4 w-4 text-amber-500" aria-label="Tiket baru" />}
            Kamar {ticket.roomNumber}
          </p>
          <p className="text-xs text-slate-500">{ticket.guestName}</p>
        </div>
        <div className="text-right">
          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">{DEPARTMENT_LABEL[ticket.department]}</span>
          <p className="mt-1 text-[11px] text-slate-400">{timeAgo(ticket.createdAt, now)}</p>
        </div>
      </div>

      <div className="mt-2">
        <TicketItemList items={ticket.items} variant="compact" />
      </div>
      {ticket.notes && <p className="mt-2 rounded bg-amber-50 px-2 py-1 text-xs text-amber-900">📝 {ticket.notes}</p>}
      {ticket.totalAmount > 0 && <p className="mt-1 text-xs font-semibold text-slate-600">{formatPrice(ticket.totalAmount)}</p>}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {canAct
          ? ACTIONS[ticket.status].map((action) => (
              <Button key={action.to} size="sm" variant={action.variant} icon={action.icon} disabled={busy} onClick={() => onAction(action.to)}>
                {action.label}
              </Button>
            ))
          : ACTIONS[ticket.status].length > 0 && (
              <span className="flex items-center gap-1 text-[11px] text-slate-400">
                <Lock className="h-3 w-3" aria-hidden /> Ditangani {DEPARTMENT_LABEL[ticket.department]}
              </span>
            )}
        <Button size="sm" variant="secondary" icon={MessageCircle} className="relative ml-auto" onClick={onChat} aria-label={`Chat kamar ${ticket.roomNumber}`}>
          {ticket.messages.length}
          {awaitingReply && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-rose-500" />}
        </Button>
      </div>
    </Card>
  );
}
