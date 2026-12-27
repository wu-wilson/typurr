import React from 'react';

import { art, hideBroken } from '../../lib/art';

export const MYSTERY_BOX_ART = art('boxes/mystery.svg');

export const MYSTERY_BOX_SIZE = { width: 40, height: 36 } as const;

interface MysteryBoxProps {
  scale: number;
  decorative?: boolean;
  style?: React.CSSProperties;
}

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
