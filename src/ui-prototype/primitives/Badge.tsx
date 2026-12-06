import React from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Home,
  Info,
  Wrench,
  XCircle,
} from 'lucide-react';

export type BadgeTone = 'success' | 'warning' | 'error' | 'neutral' | 'info';
export type BadgeIconKind =
  | 'verified'
  | 'pending'
  | 'warning'
  | 'error'
  | 'occupied'
  | 'vacant'
  | 'notice'
  | 'ticket'
  | 'calendar'
  | 'info';

export interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  icon?: BadgeIconKind;
  className?: string;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  success: 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]',
  warning: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]',
  error: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
  info: 'bg-[#F0FDFA] text-[#115E59] border-[#99F6E4]',
  neutral: 'bg-[#F8FAFC] text-[#334155] border-[#E2E8F0]',
};

function renderIcon(kind: BadgeIconKind) {
  const cls = 'w-3.5 h-3.5 shrink-0';
  switch (kind) {
    case 'verified':
    case 'occupied':
      return <CheckCircle2 className={cls} aria-hidden="true" />;
    case 'pending':
      return <Clock className={cls} aria-hidden="true" />;
    case 'warning':
      return <AlertTriangle className={cls} aria-hidden="true" />;
    case 'error':
      return <XCircle className={cls} aria-hidden="true" />;
    case 'vacant':
      return <Home className={cls} aria-hidden="true" />;
    case 'notice':
    case 'calendar':
      return <CalendarClock className={cls} aria-hidden="true" />;
    case 'ticket':
      return <Wrench className={cls} aria-hidden="true" />;
    case 'info':
    default:
      return <Info className={cls} aria-hidden="true" />;
  }
}

export function Badge({
  label,
  tone = 'neutral',
  icon = 'info',
  className = '',
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[8px] border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${TONE_CLASSES[tone]} ${className}`}
    >
      {renderIcon(icon)}
      <span>{label}</span>
    </span>
  );
}
