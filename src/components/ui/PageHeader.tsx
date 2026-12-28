import type { ReactNode } from 'react';

interface Props {
  title: string;
  description?: string;
  actions?: ReactNode;
  /** compact = judul halaman mobile tamu. */
  size?: 'default' | 'compact';
}

export function PageHeader({ title, description, actions, size = 'default' }: Props) {
  return (
    <header className={size === 'compact' ? 'mb-4' : 'mb-6 flex flex-wrap items-center justify-between gap-4'}>
      <div>
        <h1 className={size === 'compact' ? 'text-xl font-bold' : 'text-2xl font-bold'}>{title}</h1>
        {description && <p className="text-sm text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  );
}
