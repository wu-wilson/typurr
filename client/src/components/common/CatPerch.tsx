import React from 'react';

import { useBreakpoint } from '../../hooks/useBreakpoint';

interface CatPerchProps {
  /** Which end of the edge it stands at: `end` as on the words card, `start` as on results, or `center`. */
  align?: 'start' | 'end' | 'center';
  /** Its distance from that end in px: 32 from desktop up and 16 on a phone unless given. Ignored at the center. */
  inset?: number;
  /** A surface with no border, like the reveal's card, so the row stands at 100% instead of over a 1px border. */
  borderless?: boolean;
  /** The space between what stands on the edge, like a box and a cat, in px. */
  gap?: number;
  /** The cats, boxes and lines that stand there, bottom aligned, the cats and boxes at a whole scale. */
  children: React.ReactNode;
}

/**
 * Stands cats on a surface's top edge, in a bottom aligned row whose bottom lands on the top of the surface's border.
 * @param props - The end it stands at and how far in, whether the surface has a border, the gap, and what stands there.
 *   The surface must be `relative`, as `Card` is
 * @returns The perch, where every pose's bottom row, its feet, touches the edge with no gap
 */
export const CatPerch: React.FC<CatPerchProps> = ({ align = 'end', inset, borderless = false, gap = 14, children }) => {
  const phone = useBreakpoint() === 'phone';
  const side = inset ?? (phone ? 16 : 32);
  const place: React.CSSProperties =
    align === 'center' ? { left: 0, right: 0 } : align === 'start' ? { left: side } : { right: side };

  return (
    <div
      className={`absolute z-perch flex items-end ${align === 'center' ? 'justify-center' : ''} ${borderless ? 'bottom-full' : 'bottom-[calc(100%+1px)]'}`}
      style={{ ...place, gap }}
    >
      {children}
    </div>
  );
};

interface CatStandProps {
  /** The hairline's width: 52px on tiles, 120px on a pick card (72 on a phone), `min(480px, 100%)` on pages like Not found. */
  width: number | string;
  /** The unmet floor's color, as under an unmet cat's silhouette. */
  unmet?: boolean;
  /** What stands on the line, centered and bottom aligned. It may be wider than the line. */
  children: React.ReactNode;
  className?: string;
}

/**
 * A hairline floor for a cat outside a card or the room: a 1px line right under its feet.
 * @param props - The line's width, whether it's an unmet cat's, what stands on it, and classes
 * @returns The stand, a span so a tile's button or a pick card's label can hold it
 */
export const CatStand: React.FC<CatStandProps> = ({ width, unmet = false, children, className = '' }) => (
  <span className={`flex flex-none items-end justify-center border-b ${unmet ? 'border-unmet-floor' : 'border-line-strong'} ${className}`} style={{ width }}>
    {children}
  </span>
);
