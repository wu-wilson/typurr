import React from 'react';

import { poseArt } from './CatSprite';

import { usePlayer } from '../../store/player';

import { hideBroken } from '../../lib/art';

interface ProfileCatProps {
  /** The profile cat's id, or null before the first cat, which shows the account's initial. */
  id: string | null;
  /** 34px with the cat at 1x, as in the header and the menu, or 64px at 2x, as on the Account page. */
  size?: 'md' | 'lg';
  className?: string;
}

/**
 * The profile picture: the cat sitting in a square on the look's avatar backing, cut off at the bottom.
 * @param props - The cat, or null for the account's initial on `wash-2`, the size and classes
 * @returns The picture, hidden from screen readers since the name beside it or the button around it speaks for it
 */
export const ProfileCat: React.FC<ProfileCatProps> = ({ id, size = 'md', className = '' }) => {
  // The name's first letter or digit, else the email's, so a name that opens with an emoji shows a letter, never half the
  // emoji.
  const initial = usePlayer((state) => (`${state.name ?? ''} ${state.email ?? ''}`.match(/[\p{L}\p{N}]/u)?.[0] ?? '').toUpperCase());
  const large = size === 'lg';
  const box = large ? 'h-16 w-16' : 'h-[34px] w-[34px]';

  if (!id) {
    return (
      <span aria-hidden="true" className={`grid flex-none place-items-center rounded bg-wash-2 font-medium text-ink-3 ${box} ${large ? 'text-[24px]' : 'text-[14px]'} ${className}`}>
        {initial}
      </span>
    );
  }
  return (
    <span aria-hidden="true" className={`flex flex-none items-start justify-center overflow-hidden rounded bg-cat-bg ${box} ${className}`}>
      {/* Keyed by the cat, so one whose picture didn't load never hides the next. */}
      <img
        key={id}
        src={poseArt(id, 'sit')}
        alt=""
        draggable={false}
        onError={hideBroken}
        width={large ? 64 : 32}
        height={large ? 64 : 32}
        className={`pixelated block flex-none ${large ? 'mt-1' : 'mt-[3px]'}`}
      />
    </span>
  );
};
