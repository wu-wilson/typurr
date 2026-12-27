import React from 'react';

import { CountUp } from '../common/CountUp';
import { KibbleBowl } from '../common/Kibble';

import { GIFT_BEATS } from '../../constants/animations';

interface GiftTileProps {
  ref: React.Ref<HTMLSpanElement>;
  amount: number;
  still: boolean;
}

export const GiftTile: React.FC<GiftTileProps> = ({ ref, amount, still }) => (
  <span
    aria-hidden="true"
    className="gift-pop relative mx-auto flex h-[112px] w-[112px] flex-col overflow-hidden rounded border border-tint-line bg-surface shadow-card md:h-[120px] md:w-[120px]"
    style={{ animationDelay: `${GIFT_BEATS.tile}ms` }}
  >
    <span className="relative flex flex-1 items-center justify-center overflow-hidden">
      <span ref={ref}>
        <KibbleBowl />
      </span>
      <span className="gift-glint absolute -top-1/2 left-0 h-[200%] w-6 bg-white" style={{ animationDelay: `${GIFT_BEATS.glint}ms` }} />
    </span>
    <span className="block border-t border-tint-line font-mono text-body leading-[29px] text-ink">
      ×{still ? amount : <CountUp from={0} to={amount} delayMs={GIFT_BEATS.count} />}
    </span>
  </span>
);
