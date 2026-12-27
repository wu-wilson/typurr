import React from 'react';

import { keyLines } from './keyHeat';

import type { KeyStat } from './keyHeat';

export type TipSide = 'below' | 'belowStart' | 'belowEnd' | 'rowStart';

const SIDES: Record<TipSide, string> = {
  below: 'left-1/2 top-[calc(100%+9px)] -translate-x-1/2',
  belowStart: 'left-0 top-[calc(100%+9px)]',
  belowEnd: 'right-0 top-[calc(100%+9px)]',
  rowStart: 'left-0 top-[calc(100%+6px)]',
};

interface KeyTipProps {
  stat: KeyStat;
  side: TipSide;
}

export const KeyTip: React.FC<KeyTipProps> = ({ stat, side }) => {
  const [missed, presses] = keyLines(stat);

  return (
    <span
      aria-hidden="true"
      className={`tip pointer-events-none whitespace-nowrap text-left font-sans ${SIDES[side]}`}
    >
      <b className="font-medium">{missed}</b>
      <br />
      <span className="text-[color-mix(in_srgb,white_70%,transparent)]">{presses}</span>
    </span>
  );
};
