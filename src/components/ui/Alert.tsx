import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { cn } from '../../lib/cn';

type Tone = 'error' | 'info' | 'success';

const TONE: Record<Tone, { box: string; icon: typeof Info }> = {
  error: { box: 'bg-rose-50 text-rose-700 ring-rose-200', icon: AlertCircle },
  info: { box: 'bg-sky-50 text-sky-800 ring-sky-200', icon: Info },
  success: { box: 'bg-emerald-50 text-emerald-800 ring-emerald-200', icon: CheckCircle2 },
};

interface Props {
  tone?: Tone;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}

/** Pesan status. Tone error memakai role="alert" agar diumumkan screen reader. */
export function Alert({ tone = 'error', children, action, className }: Props) {
  const { box, icon: Icon } = TONE[tone];
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn('flex items-start gap-2 rounded-lg p-3 text-sm ring-1 ring-inset', box, className)}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">{children}</div>
      {action}
    </div>
  );
}
