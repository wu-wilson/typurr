import React from 'react';

import { GIFT_BEATS } from '../../constants/animations';

const RAY_COUNT = 16;
const REACH = 340;
const HALF_WIDTH = 21;

export const GiftRays: React.FC = () => (
  <span aria-hidden="true" className="gift-in absolute left-1/2 top-1/2 -z-10" style={{ animationDelay: `${GIFT_BEATS.tile}ms` }}>
    <svg
      width={REACH * 2}
      height={REACH * 2}
      viewBox={`${-REACH} ${-REACH} ${REACH * 2} ${REACH * 2}`}
      className="gift-turn absolute -translate-x-1/2 -translate-y-1/2"
    >
      <g className="fill-acc" opacity="0.1">
        {Array.from({ length: RAY_COUNT }, (_, ray) => (
          <polygon key={ray} points={`0,0 ${-HALF_WIDTH},${-REACH} ${HALF_WIDTH},${-REACH}`} transform={`rotate(${(ray * 360) / RAY_COUNT})`} />
        ))}
      </g>
    </svg>
  </span>
);
