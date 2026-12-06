import React from 'react';

export interface CardProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  elevated?: boolean;
  glass?: boolean;
  onClick?: () => void;
}

export function Card({
  children,
  className = '',
  padding = 'md',
  elevated = false,
  glass = false,
  onClick,
}: CardProps) {
  const padClass =
    padding === 'none'
      ? 'p-0'
      : padding === 'sm'
        ? 'p-4'
        : padding === 'lg'
          ? 'p-6 sm:p-8'
          : 'p-5 sm:p-6';

  const surfaceClass = glass
    ? 'bg-white/80 backdrop-blur-xl border border-white/85 ring-1 ring-slate-900/[0.05]'
    : 'bg-white/95 backdrop-blur-sm border border-[#DCE7E9]';

  const shadowClass = elevated
    ? 'shadow-[0_6px_16px_rgba(15,23,42,0.05),0_20px_42px_-14px_rgba(15,23,42,0.12)]'
    : 'shadow-[0_1px_2px_rgba(15,23,42,0.03),0_6px_18px_-10px_rgba(15,23,42,0.08)]';

  const interactiveClass = onClick
    ? 'cursor-pointer transition-all duration-150 hover:border-[#A7F3D0] hover:shadow-[0_8px_24px_-10px_rgba(5,150,105,0.16)] text-left w-full'
    : '';

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`rounded-[16px] ${surfaceClass} ${shadowClass} ${padClass} ${interactiveClass} ${className}`}
      >
        {children}
      </button>
    );
  }

  return (
    <div
      className={`rounded-[16px] ${surfaceClass} ${shadowClass} ${padClass} ${className}`}
    >
      {children}
    </div>
  );
}
