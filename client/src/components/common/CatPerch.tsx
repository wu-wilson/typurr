import React from 'react';

import { useBreakpoint } from '../../hooks/useBreakpoint';

const CORNER_PX = 8;

type PerchAlign = 'start' | 'end' | 'center' | 'halves';

const LAYOUTS: Record<PerchAlign, string> = { start: 'flex', end: 'flex', center: 'flex justify-center', halves: 'grid grid-cols-2' };

interface CatPerchProps {
  align?: PerchAlign;
  inset?: number;
  borderless?: boolean;
  gap?: number;
  children: React.ReactNode;
}

export const CatPerch: React.FC<CatPerchProps> = ({ align = 'end', inset, borderless = false, gap = 14, children }) => {
  const phone = useBreakpoint() === 'phone';
  const side = inset ?? (phone ? 16 : 32);
  const places: Record<PerchAlign, React.CSSProperties> = {
    start: { left: side },
    end: { right: side },
    center: { left: CORNER_PX, right: CORNER_PX },
    halves: { left: 0, right: 0 },
  };

  return (
    <div
      className={`absolute bottom-full z-perch items-end ${LAYOUTS[align]} ${borderless ? '' : 'border-b border-transparent'}`}
      style={{ ...places[align], gap }}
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
