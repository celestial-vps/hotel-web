import type { TicketItem } from '../types/api.types';
import { formatPrice } from '../lib/format';

interface Props {
  items: TicketItem[];
  /** detailed = dengan harga per baris (tamu); compact = ringkas (board staf). */
  variant?: 'detailed' | 'compact';
}

export function TicketItemList({ items, variant = 'detailed' }: Props) {
  if (variant === 'compact') {
    return (
      <ul className="space-y-0.5 text-sm">
        {items.map((item, i) => (
          <li key={`${item.catalogItemId}-${i}`}>
            <span className="font-medium">{item.quantity}×</span> {item.name}
            {item.selectedVariants.length > 0 && (
              <span className="text-xs text-slate-500"> ({item.selectedVariants.map((v) => v.optionLabel).join(', ')})</span>
            )}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ul className="space-y-1 text-sm">
      {items.map((item, i) => (
        <li key={`${item.catalogItemId}-${i}`} className="flex justify-between gap-2">
          <span className="min-w-0">
            {item.quantity}× {item.name}
            {item.selectedVariants.length > 0 && (
              <span className="block text-xs text-slate-500">{item.selectedVariants.map((v) => v.optionLabel).join(', ')}</span>
            )}
          </span>
          <span className="shrink-0 text-slate-600">{formatPrice(item.subtotal)}</span>
        </li>
      ))}
    </ul>
  );
}
