import React from 'react';

import { keyLines } from './keyHeat';

import type { KeyStat } from './keyHeat';

/** Where a tip opens: centered under its key, lined up with a key's edge near a row's end, or under a list row. */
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

/**
 * A tricky key's numbers in an ink tip: how often it's missed, then out of how many presses.
 * @param props - The key and where its tip opens
 * @returns The tip, hidden from screen readers, since the key itself is named with the same lines
 */
export const KeyTip: React.FC<KeyTipProps> = ({ stat, side }) => {
  // The presses come too, since a percent alone would make a rare key look worse than it is.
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
