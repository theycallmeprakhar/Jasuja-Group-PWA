import React from 'react';
import { AlertCircle, CheckCircle2, Info, Loader2, X } from 'lucide-react';

export interface InlineFeedbackProps {
  tone: 'info' | 'success' | 'error';
  message: string;
  onDismiss?: () => void;
}

export function InlineFeedback({ tone, message, onDismiss }: InlineFeedbackProps) {
  const styles =
    tone === 'success'
      ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
      : tone === 'error'
        ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
        : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#334155]';

  const Icon =
    tone === 'success'
      ? CheckCircle2
      : tone === 'error'
        ? AlertCircle
        : message.toLowerCase().includes('saving') || message.toLowerCase().includes('deleting')
          ? Loader2
          : Info;

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-[12px] border px-4 py-3 text-xs font-medium flex items-center justify-between gap-3 ${styles}`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <Icon
          className={`w-4 h-4 shrink-0 ${Icon === Loader2 ? 'animate-spin' : ''}`}
          aria-hidden="true"
        />
        <span className="break-words">{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="p-1 rounded hover:bg-black/5 shrink-0 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
