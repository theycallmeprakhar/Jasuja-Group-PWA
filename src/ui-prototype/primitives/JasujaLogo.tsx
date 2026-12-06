import React from 'react';
import { BRAND } from '../../config/brand';

export interface JasujaLogoProps {
  animateOnMount?: boolean;
  showWordmark?: boolean;
  inverted?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function JasujaLogo({
  animateOnMount = false,
  showWordmark = true,
  inverted = false,
  size = 'md',
  className = '',
}: JasujaLogoProps) {
  const iconDim = size === 'sm' ? 30 : size === 'lg' ? 42 : 34;

  return (
    <span
      className={`inline-flex items-center gap-2.5 select-none ${
        animateOnMount ? 'animate-brand-reveal' : ''
      } ${className}`}
    >
      <svg
        width={iconDim}
        height={iconDim}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 drop-shadow-[0_2px_6px_rgba(5,150,105,0.22)]"
      >
        <rect
          x="2.5"
          y="2.5"
          width="31"
          height="31"
          rx="9"
          fill={inverted ? 'rgba(255,255,255,0.14)' : '#059669'}
          stroke={inverted ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.28)'}
          strokeWidth="1.15"
        />
        {/* Architectural twin-pillar JG monogram */}
        <path
          d="M10.8 10.5H17.3V21.2C17.3 23.6 15.6 25.5 12.9 25.5C11.2 25.5 10.0 24.8 9.3 23.8L11.2 21.9C11.6 22.5 12.1 22.8 12.8 22.8C13.9 22.8 14.4 22.1 14.4 20.9V13.1H10.8V10.5Z"
          fill="#FFFFFF"
        />
        <path
          d="M25.6 13.8C24.6 13.2 23.6 12.9 22.6 12.9C20.7 12.9 19.4 14.3 19.4 18.0C19.4 21.6 20.7 23.0 22.6 23.0C23.4 23.0 24.1 22.7 24.5 22.3V19.6H22.2V17.2H27.1V23.7C25.9 24.9 24.3 25.5 22.4 25.5C18.7 25.5 16.5 22.7 16.5 18.0C16.5 13.2 18.8 10.5 22.5 10.5C24.2 10.5 25.6 11.0 26.7 11.8L25.6 13.8Z"
          fill="#D1FAE5"
        />
      </svg>
      {showWordmark && (
        <span
          className={`font-display font-semibold tracking-tight whitespace-nowrap text-[15.5px] sm:text-[17px] ${
            inverted ? 'text-white' : 'text-[#0F172A]'
          }`}
        >
          {BRAND.name}
        </span>
      )}
    </span>
  );
}
