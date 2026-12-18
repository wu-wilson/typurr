import React from 'react';

import { art } from '../../lib/art';

/** The mystery box's art. */
export const MYSTERY_BOX_ART = art('boxes/mystery.svg');

interface MysteryBoxProps {
  /** Whole screen pixels per art pixel, like 2 on the Type shelf, 4 in the reveal and the room's scale in the cafe. */
  scale: number;
  /** Names it, like A locked cat, peeking out of a box. Without one it's decorative. */
  label?: string;
  style?: React.CSSProperties;
}

/**
 * A pixel box, 40 by 36 art pixels, with a gray cat's head and paws over its rim, standing on its bottom row.
 * @param props - Its scale, its name and style
 * @returns The box
 */
export const MysteryBox: React.FC<MysteryBoxProps> = ({ scale, label, style }) => (
  <span
    role={label ? 'img' : undefined}
    aria-label={label}
    aria-hidden={label ? undefined : true}
    className="block flex-none"
    style={{ width: 40 * scale, height: 36 * scale, ...style }}
  >
    <img src={MYSTERY_BOX_ART} alt="" draggable={false} className="pixelated block h-full w-full" />
  </span>
);
