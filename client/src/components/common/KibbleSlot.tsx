import React from 'react';
import { Link } from 'react-router';

import { CountUp } from './CountUp';
import { KibbleIcon } from './Kibble';

import { flightTargetRef, useGiftReveal } from '../../hooks/useGiftReveal';
import { usePlayer } from '../../store/player';

interface KibbleSlotProps {
  /** A phone's top bar, with an 18px glyph and a smaller count. */
  compact: boolean;
}

/**
 * The header's kibble: the glyph and the count, linking to the shop.
 * @param props - Whether it's a phone's top bar, with a smaller glyph and count
 * @returns The link, 44px each way to a finger, or nothing before the first cat and for a guest. While gifts open it
 *   holds the count from before them, and as their glyph lands it bumps and counts up to the balance
 */
export const KibbleSlot: React.FC<KibbleSlotProps> = ({ compact }) => {
  const hasCats = usePlayer((state) => state.cats.length > 0);
  const kibble = usePlayer((state) => state.kibble);
  const held = useGiftReveal((state) => state.held);
  const landing = useGiftReveal((state) => state.landing);
  if (!hasCats) return null;

  return (
    <Link
      to="/shop"
      aria-label={`${kibble} kibble, open the shop`}
      className={`tap relative flex h-11 flex-none items-center font-mono leading-none text-rail-ink ${compact ? 'gap-1.5 text-[13.5px]' : 'gap-[7px] text-[14px]'}`}
    >
      <span ref={flightTargetRef} className={landing === null ? '' : 'gift-bump'}>
        <KibbleIcon size={compact ? 18 : 20} />
      </span>
      {landing === null ? (held ?? kibble) : <CountUp from={landing} to={kibble} />}
    </Link>
  );
};
