import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';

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

export function Modal({ open, title, onClose, children, footer, variant = 'center', widthClass = 'max-w-lg' }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  const container = {
    sheet: 'items-end justify-center',
    drawer: 'items-stretch justify-end',
    center: 'items-center justify-center p-4',
  }[variant];

  const panel = {
    sheet: `w-full max-w-md max-h-[90vh] rounded-t-2xl animate-slide-up`,
    drawer: `h-full w-full ${widthClass} animate-slide-left`,
    center: `w-full ${widthClass} max-h-[90vh] rounded-2xl`,
  }[variant];

  return (
    <div className={`fixed inset-0 z-50 flex ${container}`} role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="absolute inset-0 bg-slate-900/50" onClick={onClose} aria-label="Tutup" />
      <div className={`relative flex flex-col overflow-hidden bg-slate-50 shadow-2xl ${panel}`}>
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
          <h2 className="font-semibold text-slate-800">{title}</h2>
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
