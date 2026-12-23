import React from 'react';

import { art, hideBroken } from '../../lib/art';

/** The mystery box's art. */
export const MYSTERY_BOX_ART = art('boxes/mystery.svg');

/** The mystery box's footprint in art pixels. */
export const MYSTERY_BOX_SIZE = { width: 40, height: 36 } as const;

interface MysteryBoxProps {
  /** Whole screen pixels per art pixel, like 2 on the Type shelf, 4 in the reveal and the room's scale in the cafe. */
  scale: number;
  /** Leaves it unnamed, as in a box's reveal, whose dialog already names the box opening. */
  decorative?: boolean;
  style?: React.CSSProperties;
}

/**
 * A pixel box, 40 by 36 art pixels, with a gray cat's head and paws over its rim, standing on its bottom row.
 * @param props - Its scale, whether it goes unnamed, and its style
 * @returns The box, named as a locked cat peeking out of it unless it's decorative
 */
export const MysteryBox: React.FC<MysteryBoxProps> = ({ scale, decorative = false, style }) => (
  <span
    role={decorative ? undefined : 'img'}
    aria-label={decorative ? undefined : 'A locked cat, peeking out of a box'}
    aria-hidden={decorative ? true : undefined}
    className="block flex-none"
    style={{ width: MYSTERY_BOX_SIZE.width * scale, height: MYSTERY_BOX_SIZE.height * scale, ...style }}
  >
    <img src={MYSTERY_BOX_ART} alt="" draggable={false} onError={hideBroken} className="pixelated block h-full w-full" />
  </span>
);
