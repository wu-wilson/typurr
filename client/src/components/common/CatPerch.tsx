import React from 'react';

import { useBreakpoint } from '../../hooks/useBreakpoint';

const CORNER_PX = 8;

interface CatPerchProps {
  align?: 'start' | 'end' | 'center';
  inset?: number;
  borderless?: boolean;
  gap?: number;
  children: React.ReactNode;
}

export const CatPerch: React.FC<CatPerchProps> = ({ align = 'end', inset, borderless = false, gap = 14, children }) => {
  const phone = useBreakpoint() === 'phone';
  const side = inset ?? (phone ? 16 : 32);
  const place: React.CSSProperties =
    align === 'center' ? { left: CORNER_PX, right: CORNER_PX } : align === 'start' ? { left: side } : { right: side };

  return (
    <div
      className={`absolute bottom-full z-perch flex items-end ${align === 'center' ? 'justify-center' : ''} ${borderless ? '' : 'border-b border-transparent'}`}
      style={{ ...place, gap }}
    >
      {children}
    </div>
  );
};

interface CatStandProps {
  width: number | string;
  unmet?: boolean;
  children: React.ReactNode;
  className?: string;
}

export const CatStand: React.FC<CatStandProps> = ({ width, unmet = false, children, className = '' }) => (
  <span className={`flex flex-none items-end justify-center border-b ${unmet ? 'border-unmet-floor' : 'border-line-strong'} ${className}`} style={{ width }}>
    {children}
  </span>
);
