import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../../lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'success' | 'ghost' | 'danger-outline';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Ikon di kiri label. */
  icon?: LucideIcon;
  /** Menampilkan spinner & menonaktifkan tombol. */
  loading?: boolean;
  fullWidth?: boolean;
  children?: ReactNode;
}

const VARIANT: Record<ButtonVariant, string> = {
  primary: 'bg-brand-700 text-white hover:bg-brand-600',
  secondary: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
  danger: 'bg-rose-600 text-white hover:bg-rose-500',
  'danger-outline': 'border border-slate-300 bg-white text-rose-600 hover:bg-rose-50',
  success: 'bg-emerald-600 text-white hover:bg-emerald-500',
  ghost: 'text-slate-600 hover:bg-slate-100',
};

const SIZE: Record<ButtonSize, string> = {
  sm: 'gap-1.5 px-2.5 py-1 text-xs',
  md: 'gap-2 px-4 py-2 text-sm',
  lg: 'gap-2 px-4 py-3 text-sm',
};

const ICON_SIZE: Record<ButtonSize, string> = { sm: 'h-3.5 w-3.5', md: 'h-4 w-4', lg: 'h-4 w-4' };

const BASE = 'inline-flex items-center justify-center rounded-lg font-medium transition disabled:cursor-not-allowed disabled:opacity-50';

/** Class tombol untuk elemen lain (mis. <Link>) agar tampilannya konsisten dengan <Button>. */
export function buttonClasses({ variant = 'primary', size = 'md' }: { variant?: ButtonVariant; size?: ButtonSize } = {}): string {
  return cn(BASE, VARIANT[variant], SIZE[size]);
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', icon: Icon, loading = false, fullWidth = false, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(buttonClasses({ variant, size }), fullWidth && 'w-full', className)}
      {...rest}
    >
      {loading ? <Loader2 className={cn(ICON_SIZE[size], 'animate-spin')} aria-hidden /> : Icon && <Icon className={ICON_SIZE[size]} aria-hidden />}
      {children}
    </button>
  );
});

export interface IconButtonProps extends Omit<ButtonProps, 'children' | 'icon' | 'fullWidth'> {
  icon: LucideIcon;
  /** Wajib: nama aksesibel karena tombol tanpa teks. */
  label: string;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { icon: Icon, label, variant = 'ghost', size = 'md', className, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex items-center justify-center rounded-md transition disabled:cursor-not-allowed disabled:opacity-40',
        VARIANT[variant],
        size === 'sm' ? 'p-1' : 'p-1.5',
        className,
      )}
      {...rest}
    >
      <Icon className={ICON_SIZE[size]} aria-hidden />
    </button>
  );
});
