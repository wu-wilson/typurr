import React from 'react';
import { Link } from 'react-router';

import { CountUp } from './CountUp';
import { KibbleIcon } from './Kibble';

import { flightTargetRef, useGiftReveal } from '../../hooks/useGiftReveal';
import { usePlayer } from '../../store/player';

export const HEADER_KIBBLE_SIZE = { phone: 18, desktop: 20 } as const;

interface KibbleSlotProps {
  compact: boolean;
}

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
        <KibbleIcon size={compact ? HEADER_KIBBLE_SIZE.phone : HEADER_KIBBLE_SIZE.desktop} />
      </span>
      {landing === null ? (held ?? kibble) : <CountUp from={landing} to={kibble} />}
    </Link>
  );
};
