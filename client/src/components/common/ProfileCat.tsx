import React from 'react';

import { poseArt } from './CatSprite';

import { usePlayer } from '../../store/player';

import { hideBroken } from '../../lib/art';

const LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;

interface ProfileCatProps {
  id: string | null;
  size?: 'md' | 'lg';
  className?: string;
}

export const ProfileCat: React.FC<ProfileCatProps> = ({ id, size = 'md', className = '' }) => {
  const initial = usePlayer((state) => (`${state.name ?? ''} ${state.email ?? ''}`.match(LETTER_OR_DIGIT)?.[0] ?? '').toUpperCase());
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
