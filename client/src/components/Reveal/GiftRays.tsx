import React from 'react';

import { GIFT_BEATS } from '../../constants/animations';

/** How many rays fan out, evenly around. */
const RAYS = 16;

/** How far each ray reaches from the middle (px), past every corner of the stage. */
const REACH = 340;

/** A ray's half width at its far end (px). */
const HALF = 21;

/**
 * Flat rays in the accent fanning out from behind a gift's tile, fading in as it pops and turning slowly.
 * @returns The rays, one element that turns, decorative, centered on where it's placed
 */
export const GiftRays: React.FC = () => (
  <span aria-hidden="true" className="gift-in absolute left-1/2 top-1/2 -z-10" style={{ animationDelay: `${GIFT_BEATS.tile}ms` }}>
    <svg
      width={REACH * 2}
      height={REACH * 2}
      viewBox={`${-REACH} ${-REACH} ${REACH * 2} ${REACH * 2}`}
      className="gift-turn absolute -translate-x-1/2 -translate-y-1/2"
    >
      <g className="fill-acc" opacity="0.1">
        {Array.from({ length: RAYS }, (_, ray) => (
          <polygon key={ray} points={`0,0 ${-HALF},${-REACH} ${HALF},${-REACH}`} transform={`rotate(${(ray * 360) / RAYS})`} />
        ))}
      </g>
    </svg>
  </span>
);
