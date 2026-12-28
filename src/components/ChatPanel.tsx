import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Send } from 'lucide-react';
import { requestApi } from '../api/request.api';
import { errorMessage } from '../api/axiosClient';
import { formatTime } from '../lib/format';
import type { Ticket } from '../types/api.types';

interface Props {
  ticket: Ticket;
  /** Sisi pengguna yang sedang melihat, untuk menentukan posisi bubble. */
  viewer: 'GUEST' | 'STAFF';
  onSent: (ticket: Ticket) => void;
  disabled?: boolean;
}

export function ChatPanel({ ticket, viewer, onSent, disabled = false }: Props) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [ticket.messages.length]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (!value || sending) return;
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
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {ticket.messages.length === 0 && (
          <p className="py-8 text-center text-sm text-slate-400">Belum ada pesan. Mulai percakapan.</p>
        )}
        {ticket.messages.map((m) => {
          const mine = m.senderRole === viewer;
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm shadow-sm ${
                  mine ? 'rounded-br-sm bg-brand-700 text-white' : 'rounded-bl-sm bg-white text-slate-800 ring-1 ring-slate-200'
                }`}
              >
                {!mine && <p className="mb-0.5 text-xs font-semibold text-brand-700">{m.senderName}</p>}
                <p className="whitespace-pre-wrap break-words">{m.text}</p>
                <p className={`mt-1 text-right text-[10px] ${mine ? 'text-brand-100' : 'text-slate-400'}`}>
                  {formatTime(m.createdAt)}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={submit} className="border-t border-slate-200 bg-white p-3">
        {error && <p className="mb-2 text-xs text-rose-600">{error}</p>}
        <div className="flex gap-2">
          <input
            className="input"
            placeholder={disabled ? 'Chat ditutup' : 'Tulis pesan...'}
            value={text}
            maxLength={1000}
            disabled={disabled || sending}
            onChange={(e) => setText(e.target.value)}
            aria-label="Pesan"
          />
          <button type="submit" className="btn-primary px-3" disabled={disabled || sending || !text.trim()} aria-label="Kirim">
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
