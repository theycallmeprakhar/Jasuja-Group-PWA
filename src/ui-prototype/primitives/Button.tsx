import React from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  errorState?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  errorState = false,
  leftIcon,
  rightIcon,
  children,
  className = '',
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  const sizeClasses =
    size === 'sm'
      ? 'min-h-[36px] px-3 py-1.5 text-xs'
      : size === 'lg'
        ? 'min-h-[46px] px-5.5 py-2.5 text-sm'
        : 'min-h-[40px] px-4 py-2 text-[13.5px]';

  const variantClasses = errorState
    ? 'bg-[#DC2626] text-white border border-[#B91C1C] shadow-[0_1px_2px_rgba(185,28,28,0.2)] hover:bg-[#B91C1C]'
    : variant === 'primary'
      ? 'bg-[#059669] text-white border border-[#047857] shadow-[0_1px_2px_rgba(4,120,87,0.22),0_6px_14px_-6px_rgba(5,150,105,0.40)] hover:bg-[#047857] active:bg-[#065F46]'
      : variant === 'secondary'
        ? 'bg-white/92 text-[#0F172A] border border-[#D4E4DC] shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:bg-white hover:border-[#A7F3D0] hover:text-[#047857]'
        : variant === 'danger'
          ? 'bg-white text-[#B91C1C] border border-[#FECACA] hover:bg-[#FEF2F2] hover:border-[#FCA5A5]'
          : 'bg-transparent text-[#475569] border border-transparent hover:bg-[#ECFDF5]/85 hover:text-[#047857]';

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-[10px] font-medium whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${sizeClasses} ${variantClasses} ${className}`}
      {...rest}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
      ) : errorState ? (
        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
      ) : (
        leftIcon && <span className="shrink-0 inline-flex">{leftIcon}</span>
      )}
      <span>{children}</span>
      {!loading && rightIcon && <span className="shrink-0 inline-flex">{rightIcon}</span>}
    </button>
  );
}
