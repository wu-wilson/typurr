import React from 'react';

import { BOX_COST } from '../../constants/economy';

interface KibbleIconProps {
  /** Its size in px: 16 in the header and kibble lines, 15 on a phone's bar, 20 or 22 beside a price, 56 on a gift's tile. */
  size?: number;
}

/**
 * The kibble glyph: a bowl drawn in the current text color, heaped with three pellets in the worn cat's accent.
 * @param props - Its size
 * @returns The glyph, decorative since a count or a price always names it
 */
export const KibbleIcon: React.FC<KibbleIconProps> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" className="block flex-none">
    <g className="fill-acc">
      <circle cx="5.3" cy="6.35" r="1.55" />
      <circle cx="8.15" cy="5.25" r="1.7" />
      <circle cx="10.95" cy="6.4" r="1.5" />
    </g>
    <path
      d="M1.75 8.5h12.5M2.9 8.5l.8 3.75a1.5 1.5 0 0 0 1.47 1.19h5.66a1.5 1.5 0 0 0 1.47-1.19l.8-3.75"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

interface KibbleBarProps {
  /** Kibble so far. */
  value: number;
}

/**
 * The meter toward the next box: 96 by 4 on the tint, filled in the accent.
 * @param props - The kibble so far
 * @returns The meter, decorative since the line beside it says how much more
 */
export const KibbleBar: React.FC<KibbleBarProps> = ({ value }) => (
  <span aria-hidden="true" className="block h-1 w-24 flex-none overflow-hidden rounded-2xs bg-tint">
    <b className="block h-full rounded-2xs bg-acc" style={{ width: `${Math.min(100, (value / BOX_COST) * 100)}%` }} />
  </span>
);
