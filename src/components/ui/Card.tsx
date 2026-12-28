import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../../lib/cn';

interface Props extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'article' | 'section';
  padding?: 'none' | 'sm' | 'md';
  children: ReactNode;
}

const PADDING = { none: '', sm: 'p-3', md: 'p-4' } as const;

export function Card({ as: Tag = 'div', padding = 'md', className, children, ...rest }: Props) {
  return (
    <Tag className={cn('rounded-xl border border-slate-200 bg-white shadow-sm', PADDING[padding], className)} {...rest}>
      {children}
    </Tag>
  );
}
