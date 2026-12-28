import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, MessageCircle, XCircle } from 'lucide-react';
import { useRealtimeTickets } from '../../hooks/useRealtimeTickets';
import { requestApi } from '../../api/request.api';
import { errorMessage } from '../../api/axiosClient';
import { CATEGORY_LABEL, formatDateTime, formatPrice } from '../../lib/format';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';
import { ChatPanel } from '../../components/ChatPanel';
import type { Ticket } from '../../types/api.types';

export function MyRequestsPage() {
  const { tickets, loading, error, applyLocal } = useRealtimeTickets({ listenCreated: false });
  const [chatId, setChatId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const chatTicket = tickets.find((t) => t.id === chatId) ?? null;

  const cancel = async (ticket: Ticket) => {
    if (!window.confirm('Batalkan permintaan ini?')) return;
    setCancellingId(ticket.id);
    setActionError(null);
    try {
      applyLocal(await requestApi.cancel(ticket.id));
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setCancellingId(null);
    }
  };

  if (loading) return <LoadingSpinner className="py-16" label="Memuat permintaan..." />;
  if (error) return <EmptyState title="Gagal memuat" description={error} />;

  return (
    <div className="space-y-3 p-4">
      <h1 className="text-xl font-bold">Permintaan Saya</h1>

      {tickets.length === 0 && (
        <EmptyState
          icon={ClipboardList}
          title="Belum ada permintaan"
          description="Permintaan layanan Anda akan muncul di sini beserta statusnya."
          action={<Link to="/guest/home" className="btn-primary">Lihat Layanan</Link>}
        />
      )}

      {actionError && <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{actionError}</div>}

      {tickets.map((ticket) => (
        <TicketCard
          key={ticket.id}
          ticket={ticket}
          cancelling={cancellingId === ticket.id}
          onChat={() => setChatId(ticket.id)}
          onCancel={() => void cancel(ticket)}
        />
      ))}

      {chatTicket && (
        <Modal open variant="sheet" title={`Chat · ${CATEGORY_LABEL[chatTicket.category]}`} onClose={() => setChatId(null)}>
          <div className="flex h-[60vh] flex-col">
            <ChatPanel
              ticket={chatTicket}
              viewer="GUEST"
              onSent={applyLocal}
              disabled={chatTicket.status === 'CANCELLED'}
            />
          </div>
        </Modal>
      )}
    </div>
  );
}

interface TicketCardProps {
  ticket: Ticket;
  cancelling: boolean;
  onChat: () => void;
  onCancel: () => void;
}

function TicketCard({ ticket, cancelling, onChat, onCancel }: TicketCardProps) {
  const unreadFromStaff = ticket.messages.length > 0 && ticket.messages[ticket.messages.length - 1]?.senderRole === 'STAFF';

  return (
    <article className="card p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold">{CATEGORY_LABEL[ticket.category]}</p>
          <p className="text-xs text-slate-500">
            #{ticket.id.slice(-6).toUpperCase()} · {formatDateTime(ticket.createdAt)}
          </p>
        </div>
        <StatusBadge status={ticket.status} />
      </div>

      <ul className="mt-3 space-y-1 text-sm">
        {ticket.items.map((item, i) => (
          <li key={`${item.catalogItemId}-${i}`} className="flex justify-between gap-2">
            <span className="min-w-0">
              {item.quantity}× {item.name}
              {item.selectedVariants.length > 0 && (
                <span className="block text-xs text-slate-500">
                  {item.selectedVariants.map((v) => v.optionLabel).join(', ')}
                </span>
              )}
            </span>
            <span className="shrink-0 text-slate-600">{formatPrice(item.subtotal)}</span>
          </li>
        ))}
      </ul>
      {ticket.notes && <p className="mt-2 rounded-lg bg-slate-50 p-2 text-xs text-slate-600">Catatan: {ticket.notes}</p>}

      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
        <span className="font-semibold">{formatPrice(ticket.totalAmount)}</span>
        <div className="flex items-center gap-2">
          {ticket.status === 'PENDING' && (
            <button type="button" onClick={onCancel} disabled={cancelling} className="btn-secondary py-1.5 text-rose-600">
              <XCircle className="h-4 w-4" /> {cancelling ? 'Membatalkan...' : 'Batalkan'}
            </button>
          )}
          <button type="button" onClick={onChat} className="btn-secondary relative py-1.5">
            <MessageCircle className="h-4 w-4" /> Chat
            {ticket.messages.length > 0 && <span className="text-xs text-slate-500">({ticket.messages.length})</span>}
            {unreadFromStaff && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-rose-500" />}
          </button>
        </div>
      </div>
    </article>
  );
}
