import { Loader2 } from 'lucide-react';

interface Props {
  label?: string;
  fullScreen?: boolean;
  className?: string;
}

export function LoadingSpinner({ label, fullScreen = false, className = '' }: Props) {
  const content = (
    <div role="status" className={`flex flex-col items-center justify-center gap-2 text-slate-500 ${className}`}>
      <Loader2 className="h-6 w-6 animate-spin text-brand-600" aria-hidden />
      {label && <span className="text-sm">{label}</span>}
      <span className="sr-only">Memuat</span>
    </div>
  );
  return fullScreen ? <div className="flex min-h-screen items-center justify-center">{content}</div> : content;
}
