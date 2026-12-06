import React from 'react';

export function Skeleton({ className = 'h-4 w-full' }: { className?: string }) {
  return (
    <div
      className={`rounded-[10px] bg-[#E2E8F0]/70 animate-pulse ${className}`}
      aria-hidden="true"
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-label="Loading workspace">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="rounded-[16px] bg-white border border-[#E2E8F0] p-5 space-y-3">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-7 w-36" />
            <Skeleton className="h-3 w-24" />
          </div>
        ))}
      </div>
      <div className="rounded-[16px] bg-white border border-[#E2E8F0] p-6 space-y-4">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-56 w-full" />
      </div>
    </div>
  );
}
