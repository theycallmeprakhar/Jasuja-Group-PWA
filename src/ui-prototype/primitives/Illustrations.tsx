import React from 'react';
import { Button } from './Button';

export function EmptyStateIllustration({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-6 rounded-[16px] bg-white border border-[#E2E8F0]">
      <svg
        width="104"
        height="88"
        viewBox="0 0 104 88"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="mb-4"
      >
        <rect x="14" y="68" width="76" height="6" rx="3" fill="#E2E8F0" />
        <rect
          x="26"
          y="22"
          width="52"
          height="46"
          rx="6"
          fill="#F8FAFC"
          stroke="#CBD5E1"
          strokeWidth="1.5"
        />
        <path d="M36 36H68M36 46H58M36 56H52" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
        <circle cx="74" cy="24" r="10" fill="#ECFDF5" stroke="#047857" strokeWidth="1.5" />
        <path d="M70 24H78M74 20V28" stroke="#047857" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <h3 className="font-display text-base font-semibold text-[#0F172A]">{title}</h3>
      <p className="text-sm text-[#475569] mt-1.5 max-w-md">{description}</p>
      {actionLabel && onAction && (
        <div className="mt-5">
          <Button variant="secondary" size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}

export function SuccessIllustration({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-col items-center text-center py-8 px-6 rounded-[16px] bg-[#ECFDF5]/60 border border-[#A7F3D0]">
      <svg
        width="72"
        height="72"
        viewBox="0 0 72 72"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="mb-3"
      >
        <circle cx="36" cy="36" r="30" fill="#FFFFFF" stroke="#047857" strokeWidth="2" />
        <path
          d="M24 36.5L32.5 45L49 28"
          stroke="#047857"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <h3 className="font-display text-lg font-semibold text-[#065F46]">{title}</h3>
      <p className="text-sm text-[#334155] mt-1 max-w-md">{description}</p>
    </div>
  );
}

export function ErrorIllustration({
  title,
  description,
  onRetry,
}: {
  title: string;
  description: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center text-center py-8 px-6 rounded-[16px] bg-[#FEF2F2]/60 border border-[#FECACA]">
      <svg
        width="72"
        height="72"
        viewBox="0 0 72 72"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="mb-3"
      >
        <circle cx="36" cy="36" r="30" fill="#FFFFFF" stroke="#B91C1C" strokeWidth="2" />
        <path d="M36 22V40" stroke="#B91C1C" strokeWidth="3" strokeLinecap="round" />
        <circle cx="36" cy="48" r="2.2" fill="#B91C1C" />
      </svg>
      <h3 className="font-display text-base font-semibold text-[#991B1B]">{title}</h3>
      <p className="text-sm text-[#475569] mt-1 max-w-md">{description}</p>
      {onRetry && (
        <div className="mt-4">
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Retry
          </Button>
        </div>
      )}
    </div>
  );
}

export function IsometricSkylineFallback({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 640 380"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`w-full h-auto ${className}`}
      role="img"
      aria-label="Isometric architectural illustration of three residential towers on plinths"
    >
      <rect width="640" height="380" rx="20" fill="#F8FAFC" />
      {/* Subtle blueprint ground grid */}
      <path d="M40 300L320 220L600 300L320 364L40 300Z" fill="#EDF3EF" stroke="#CBD5E1" />

      {/* Left Tower — Baner Courtyard */}
      <g>
        <path d="M90 278L160 256L224 278L154 300L90 278Z" fill="#E2E8F0" />
        <path d="M108 156L160 138V266L108 284V156Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
        <path d="M160 138L208 156V284L160 266V138Z" fill="#F1F5F3" stroke="#CBD5E1" strokeWidth="1.5" />
        <path d="M108 156L160 138L208 156L156 174L108 156Z" fill="#D1FAE5" stroke="#047857" strokeWidth="1.2" />
        {[178, 202, 226, 250].map((y) => (
          <g key={y}>
            <line x1="118" y1={y} x2="152" y2={y - 11} stroke="#94A3B8" strokeWidth="2" />
            <line x1="168" y1={y - 11} x2="198" y2={y} stroke="#047857" strokeOpacity="0.45" strokeWidth="2" />
          </g>
        ))}
      </g>

      {/* Center Hero Tower — Kothrud Enclave */}
      <g>
        <path d="M236 276L322 248L406 276L320 304L236 276Z" fill="#D1FAE5" stroke="#047857" strokeOpacity="0.4" />
        <path d="M258 84L322 62V264L258 286V84Z" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
        <path d="M322 62L384 84V286L322 264V62Z" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="1.5" />
        <path d="M258 84L322 62L384 84L320 106L258 84Z" fill="#047857" />
        {[110, 134, 158, 182, 206, 230, 254].map((y, idx) => (
          <g key={y}>
            <line
              x1="270"
              y1={y}
              x2="312"
              y2={y - 14}
              stroke={idx === 2 ? '#B45309' : '#047857'}
              strokeOpacity={idx === 2 ? 0.85 : 0.45}
              strokeWidth="3"
            />
            <line
              x1="332"
              y1={y - 14}
              x2="372"
              y2={y}
              stroke={idx === 4 ? '#B91C1C' : '#64748B'}
              strokeOpacity={idx === 4 ? 0.85 : 0.45}
              strokeWidth="3"
            />
          </g>
        ))}
      </g>

      {/* Right Tower — Sahyadri Crest */}
      <g>
        <path d="M416 278L484 256L550 278L482 300L416 278Z" fill="#E2E8F0" />
        <path d="M432 126L484 108V266L432 284V126Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
        <path d="M484 108L534 126V284L484 266V108Z" fill="#F1F5F3" stroke="#CBD5E1" strokeWidth="1.5" />
        <path d="M432 126L484 108L534 126L482 144L432 126Z" fill="#D1FAE5" stroke="#047857" strokeWidth="1.2" />
        {[148, 174, 200, 226, 252].map((y) => (
          <g key={y}>
            <line x1="442" y1={y} x2="476" y2={y - 11} stroke="#047857" strokeOpacity="0.5" strokeWidth="2.5" />
            <line x1="492" y1={y - 11} x2="524" y2={y} stroke="#94A3B8" strokeWidth="2.5" />
          </g>
        ))}
      </g>
    </svg>
  );
}
