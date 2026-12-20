import React from 'react';

import { CountUp } from '../common/CountUp';
import { KibbleIcon } from '../common/Kibble';

import { GIFT_BEATS } from '../../constants/animations';

interface GiftTileProps {
  /** The glyph, where the kibble sets off for the header. */
  ref: React.Ref<HTMLSpanElement>;
  amount: number;
  /** Shows the tile as it ends, with its quantity counted, as after a skip or under Reduce motion. */
  still: boolean;
}

/**
 * A gift as an item tile: the kibble glyph over its quantity on a white tile that pops onto the stage.
 * @param props - The glyph's ref, the amount, and whether it holds still
 * @returns The tile, decorative since the card's live line says what came. The quantity counts up from 0, and one band
 *   of light sweeps across its art
 */
export const GiftTile: React.FC<GiftTileProps> = ({ ref, amount, still }) => (
  <span
    aria-hidden="true"
    className="gift-pop relative mx-auto flex h-[112px] w-[112px] flex-col overflow-hidden rounded border border-tint-line bg-surface shadow-card md:h-[120px] md:w-[120px]"
    style={{ animationDelay: `${GIFT_BEATS.tile}ms` }}
  >
    {/* The art, which clips the glint, so it shows its whole sweep above the quantity's strip. */}
    <span className="relative flex flex-1 items-center justify-center overflow-hidden">
      <span ref={ref}>
        <KibbleIcon size={56} />
      </span>
      <span className="gift-glint absolute -top-1/2 left-0 h-[200%] w-6 bg-white" style={{ animationDelay: `${GIFT_BEATS.glint}ms` }} />
    </span>
    <span className="block border-t border-tint-line font-mono text-body leading-[29px] text-ink">
      ×{still ? amount : <CountUp from={0} to={amount} delayMs={GIFT_BEATS.count} />}
    </span>
  </span>
);
