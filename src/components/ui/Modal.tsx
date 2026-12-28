import { useEffect, useId, useRef } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/cn';

interface Props {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  /** sheet = bottom sheet mobile, drawer = panel kanan desktop, center = dialog */
  variant?: 'sheet' | 'drawer' | 'center';
  widthClass?: string;
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Dialog aksesibel: fokus masuk ke dialog saat dibuka, Tab terkunci di dalam,
 * Escape menutup, dan fokus dikembalikan ke elemen pemicu saat ditutup.
 */
export function Modal({ open, title, onClose, children, footer, variant = 'center', widthClass = 'max-w-lg' }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const panel = panelRef.current;
    const first = panel?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? panel)?.focus();

    return () => {
      document.body.style.overflow = prevOverflow;
      previouslyFocused?.focus();
    };
  }, [open]);

  if (!open) return null;

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onCloseRef.current();
      return;
    }
    if (e.key !== 'Tab' || !panelRef.current) return;
    const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    const firstItem = items[0];
    const lastItem = items[items.length - 1];
    if (!firstItem || !lastItem) return;
    if (e.shiftKey && document.activeElement === firstItem) {
      e.preventDefault();
      lastItem.focus();
    } else if (!e.shiftKey && document.activeElement === lastItem) {
      e.preventDefault();
      firstItem.focus();
    }
  };

  const container = {
    sheet: 'items-end justify-center',
    drawer: 'items-stretch justify-end',
    center: 'items-center justify-center p-4',
  }[variant];

  const panelClass = {
    sheet: 'w-full max-w-md max-h-[90vh] rounded-t-2xl animate-slide-up',
    drawer: cn('h-full w-full animate-slide-left', widthClass),
    center: cn('w-full max-h-[90vh] rounded-2xl', widthClass),
  }[variant];

  return (
    <div className={cn('fixed inset-0 z-50 flex', container)} onKeyDown={onKeyDown}>
      <div className="absolute inset-0 bg-slate-900/50" onClick={onClose} aria-hidden />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn('relative flex flex-col overflow-hidden bg-slate-50 shadow-2xl outline-none', panelClass)}
      >
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
          <h2 id={titleId} className="font-semibold text-slate-800">
            {title}
          </h2>
          <button type="button" onClick={onClose} className="rounded-full p-1 text-slate-500 hover:bg-slate-100" aria-label="Tutup">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="border-t border-slate-200 bg-white p-4">{footer}</div>}
      </div>
    </div>
  );
}
