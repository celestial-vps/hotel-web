import { useRef } from 'react';
import type { KeyboardEvent } from 'react';
import { cn } from '../../lib/cn';

export interface FilterTabOption<T extends string> {
  value: T;
  label: string;
  /** Badge angka opsional (mis. jumlah tiket pending). */
  count?: number;
}

interface Props<T extends string> {
  options: ReadonlyArray<FilterTabOption<T>>;
  value: T;
  onChange: (value: T) => void;
  label: string;
  /** segmented = tombol menyatu dalam kotak (desktop); pills = chip terpisah. */
  variant?: 'segmented' | 'pills';
  /** Tampilkan count di dalam kurung pada label, bukan badge. */
  countStyle?: 'badge' | 'inline';
}

/** Filter satu-pilihan dengan pola ARIA tablist + navigasi panah kiri/kanan. */
export function FilterTabs<T extends string>({ options, value, onChange, label, variant = 'segmented', countStyle = 'badge' }: Props<T>) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = (index + (e.key === 'ArrowRight' ? 1 : -1) + options.length) % options.length;
    const option = options[next];
    if (!option) return;
    onChange(option.value);
    refs.current[next]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(variant === 'segmented' ? 'flex rounded-lg border border-slate-200 bg-white p-1' : 'flex flex-wrap gap-2')}
    >
      {options.map((o, i) => {
        const active = o.value === value;
        const showCount = o.count !== undefined && (countStyle === 'inline' || o.count > 0);
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              'flex items-center gap-1.5 text-sm font-medium transition',
              variant === 'segmented' ? 'rounded-md px-3 py-1.5' : 'rounded-full px-3 py-1.5',
              active
                ? 'bg-slate-900 text-white'
                : variant === 'segmented'
                  ? 'text-slate-600 hover:bg-slate-100'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50',
            )}
          >
            {o.label}
            {showCount &&
              (countStyle === 'inline' ? (
                <span> ({o.count})</span>
              ) : (
                <span className={cn('rounded-full px-1.5 text-xs', active ? 'bg-white/20' : 'bg-amber-100 text-amber-800')}>{o.count}</span>
              ))}
          </button>
        );
      })}
    </div>
  );
}
