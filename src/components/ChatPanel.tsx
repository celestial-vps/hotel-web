import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Send } from 'lucide-react';
import { requestApi } from '../api/request.api';
import { errorMessage } from '../api/axiosClient';
import { formatTime } from '../lib/format';
import { cn } from '../lib/cn';
import type { Ticket } from '../types/api.types';
import { Alert, IconButton } from './ui';

interface Props {
  ticket: Ticket;
  /** Sisi pengguna yang sedang melihat, untuk menentukan posisi bubble. */
  viewer: 'GUEST' | 'STAFF';
  onSent: (ticket: Ticket) => void;
  /** Alasan chat tidak bisa dipakai (mis. tiket dibatalkan / departemen lain). */
  disabledReason?: string;
}

export function ChatPanel({ ticket, viewer, onSent, disabledReason }: Props) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const disabled = Boolean(disabledReason);

  useEffect(() => {
    bottomRef.current?.scrollIntoView?.({ behavior: 'smooth' });
  }, [ticket.messages.length]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (!value || sending || disabled) return;
    setSending(true);
    setError(null);
    try {
      const updated = await requestApi.sendMessage(ticket.id, value);
      setText('');
      onSent(updated);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex-1 space-y-3 overflow-y-auto p-4" role="log" aria-live="polite" aria-label="Percakapan">
        {ticket.messages.length === 0 && <p className="py-8 text-center text-sm text-slate-400">Belum ada pesan. Mulai percakapan.</p>}
        {ticket.messages.map((m) => {
          const mine = m.senderRole === viewer;
          return (
            <div key={m.id} className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
              <div
                className={cn(
                  'max-w-[80%] rounded-2xl px-3 py-2 text-sm shadow-sm',
                  mine ? 'rounded-br-sm bg-brand-700 text-white' : 'rounded-bl-sm bg-white text-slate-800 ring-1 ring-slate-200',
                )}
              >
                {!mine && <p className="mb-0.5 text-xs font-semibold text-brand-700">{m.senderName}</p>}
                <p className="whitespace-pre-wrap break-words">{m.text}</p>
                <p className={cn('mt-1 text-right text-[10px]', mine ? 'text-brand-100' : 'text-slate-400')}>{formatTime(m.createdAt)}</p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={submit} className="border-t border-slate-200 bg-white p-3">
        {error && <Alert className="mb-2">{error}</Alert>}
        <div className="flex gap-2">
          <input
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:bg-slate-50"
            placeholder={disabledReason ?? 'Tulis pesan...'}
            value={text}
            maxLength={1000}
            disabled={disabled || sending}
            onChange={(e) => setText(e.target.value)}
            aria-label="Pesan"
          />
          <IconButton
            type="submit"
            variant="primary"
            size="md"
            className="px-3"
            icon={Send}
            label="Kirim"
            disabled={disabled || sending || !text.trim()}
          />
        </div>
      </form>
    </div>
  );
}
