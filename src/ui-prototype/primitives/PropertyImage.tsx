import React, { useEffect, useState } from 'react';
import { Building2 } from 'lucide-react';

export interface PropertyImageProps {
  src: string;
  alt: string;
  className?: string;
  aspectClass?: string;
}

export function PropertyImage({
  src,
  alt,
  className = '',
  aspectClass = 'aspect-[4/3]',
}: PropertyImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !src) {
    return (
      <div
        className={`${aspectClass} w-full rounded-[12px] bg-gradient-to-br from-[#F1F5F3] to-[#E2E8F0] border border-[#E2E8F0] flex flex-col items-center justify-center p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Building2 className="w-7 h-7 text-[#047857] mb-1.5" aria-hidden="true" />
        <span className="text-xs font-medium text-[#475569] line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <div className={`${aspectClass} overflow-hidden rounded-[12px] bg-[#F1F5F3] ${className || 'w-full'}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}
