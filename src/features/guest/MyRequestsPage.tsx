import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, MessageCircle, XCircle } from 'lucide-react';
import { useRealtimeTickets } from '../../hooks/useRealtimeTickets';
import { requestApi } from '../../api/request.api';
import { errorMessage } from '../../api/axiosClient';
import { CATEGORY_LABEL, formatDateTime, formatPrice } from '../../lib/format';
import { ChatPanel } from '../../components/ChatPanel';
import { TicketItemList } from '../../components/TicketItemList';
import { Alert, Button, buttonClasses, Card, EmptyState, LoadingSpinner, Modal, PageHeader, StatusBadge } from '../../components/ui';
import type { Ticket } from '../../types/api.types';

export function MyRequestsPage() {
  const { tickets, loading, error, refresh, applyLocal } = useRealtimeTickets({ listenCreated: false });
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
  // Data yang sudah tampil tetap dipertahankan bila refetch berikutnya gagal.
  if (error && tickets.length === 0) {
    return <EmptyState title="Gagal memuat" description={error} action={<Button variant="secondary" onClick={() => void refresh()}>Coba lagi</Button>} />;
  }

  return (
    <div className="space-y-3 p-4">
      <PageHeader title="Permintaan Saya" size="compact" />

      {error && <Alert>{error}</Alert>}
      {actionError && <Alert>{actionError}</Alert>}

      {tickets.length === 0 && (
        <EmptyState
          icon={ClipboardList}
          title="Belum ada permintaan"
          description="Permintaan layanan Anda akan muncul di sini beserta statusnya."
          action={<Link to="/guest/home" className={buttonClasses()}>Lihat Layanan</Link>}
        />
      )}

      {tickets.map((ticket) => (
        <GuestTicketCard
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
              disabledReason={chatTicket.status === 'CANCELLED' ? 'Permintaan dibatalkan' : undefined}
            />
          </div>
        </Modal>
      )}
    </div>
  );
}

interface GuestTicketCardProps {
  ticket: Ticket;
  cancelling: boolean;
  onChat: () => void;
  onCancel: () => void;
}

function GuestTicketCard({ ticket, cancelling, onChat, onCancel }: GuestTicketCardProps) {
  const unreadFromStaff = ticket.messages[ticket.messages.length - 1]?.senderRole === 'STAFF';

  return (
    <Card as="article">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold">{CATEGORY_LABEL[ticket.category]}</p>
          <p className="text-xs text-slate-500">
            #{ticket.id.slice(-6).toUpperCase()} · {formatDateTime(ticket.createdAt)}
          </p>
        </div>
        <StatusBadge status={ticket.status} />
      </div>

      <div className="mt-3">
        <TicketItemList items={ticket.items} />
      </div>
      {ticket.notes && <p className="mt-2 rounded-lg bg-slate-50 p-2 text-xs text-slate-600">Catatan: {ticket.notes}</p>}

      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
        <span className="font-semibold">{formatPrice(ticket.totalAmount)}</span>
        <div className="flex items-center gap-2">
          {ticket.status === 'PENDING' && (
            <Button variant="danger-outline" className="py-1.5" icon={XCircle} loading={cancelling} onClick={onCancel}>
              {cancelling ? 'Membatalkan...' : 'Batalkan'}
            </Button>
          )}
          <Button variant="secondary" className="relative py-1.5" icon={MessageCircle} onClick={onChat}>
            Chat
            {ticket.messages.length > 0 && <span className="text-xs text-slate-500">({ticket.messages.length})</span>}
            {unreadFromStaff && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-rose-500" aria-label="Pesan baru dari staf" />}
          </Button>
        </div>
      </div>
    </Card>
  );
}
