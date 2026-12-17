import React from 'react';
import { Link } from 'react-router';

import { KibbleIcon } from './Kibble';

import { usePlayer } from '../../store/player';

interface KibbleSlotProps {
  /** A phone's top bar, with a 15px glyph and a smaller count. */
  compact: boolean;
}

/**
 * The header's kibble: the glyph and the count, linking to the shop.
 * @param props - Whether it's a phone's top bar, with a smaller glyph and count
 * @returns The link, 44px each way to a finger, or nothing before the first cat and for a guest
 */
export const KibbleSlot: React.FC<KibbleSlotProps> = ({ compact }) => {
  const hasCats = usePlayer((state) => state.cats.length > 0);
  const kibble = usePlayer((state) => state.kibble);
  if (!hasCats) return null;

  return (
    <Link
      to="/shop"
      aria-label={`${kibble} kibble, open the shop`}
      className={`tap relative flex h-11 flex-none items-center font-mono leading-none text-rail-ink ${compact ? 'gap-1.5 text-[13.5px]' : 'gap-[7px] text-[14px]'}`}
    >
      <KibbleIcon size={compact ? 15 : 16} />
      {kibble}
    </Link>
  );
};
