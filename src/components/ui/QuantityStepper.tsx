import { Minus, Plus, Trash2 } from 'lucide-react';
import { cn } from '../../lib/cn';

interface Props {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  size?: 'sm' | 'md';
  /** Bila true dan value === min, tombol kurang menjadi tombol hapus (memanggil onChange(0)). */
  removable?: boolean;
}

export function QuantityStepper({ value, onChange, min = 1, max = 50, size = 'md', removable = false }: Props) {
  const icon = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';
  const btn = cn('flex items-center justify-center text-slate-700 disabled:opacity-30', size === 'sm' ? 'p-1' : 'p-2');
  const canRemove = removable && value <= min;

  return (
    <div className="flex items-center rounded-lg border border-slate-300 bg-white" role="group" aria-label="Jumlah">
      <button
        type="button"
        className={btn}
        aria-label={canRemove ? 'Hapus' : 'Kurangi'}
        disabled={!removable && value <= min}
        onClick={() => onChange(canRemove ? 0 : Math.max(min, value - 1))}
      >
        {canRemove ? <Trash2 className={cn(icon, 'text-rose-600')} /> : <Minus className={icon} />}
      </button>
      <span className={cn('text-center font-semibold tabular-nums', size === 'sm' ? 'w-6 text-sm' : 'w-8')} aria-live="polite">
        {value}
      </span>
      <button type="button" className={btn} aria-label="Tambah" disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}>
        <Plus className={icon} />
      </button>
    </div>
  );
}
