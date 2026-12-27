import React from 'react';

import type { Rarity } from '../../constants/cats';

const STARS: Record<Rarity, { count: number; color: string; word: string }> = {
  common: { count: 1, color: 'text-rar-common', word: 'Common' },
  rare: { count: 2, color: 'text-rar-rare', word: 'Rare' },
  legendary: { count: 3, color: 'text-rar-legendary', word: 'Legendary' },
};

export function rarityWord(rarity: Rarity): string {
  return STARS[rarity].word;
}

interface RarityStarsProps {
  rarity: Rarity;
  size?: 11 | 12;
  word?: boolean;
}

export const RarityStars: React.FC<RarityStarsProps> = ({ rarity, size = 12, word = false }) => {
  const { count, color, word: name } = STARS[rarity];

  return (
    <span className="inline-flex flex-none items-center gap-1.5">
      <span className={`flex gap-px ${color}`} aria-hidden="true">
        {Array.from({ length: count }, (_, index) => (
          <svg key={index} width={size} height={size} viewBox="0 0 12 12" className="block flex-none">
            <path fill="currentColor" d="M6 .5 7.65 4.05 11.5 4.5 8.65 7.15 9.4 11 6 9.1 2.6 11 3.35 7.15.5 4.5 4.35 4.05Z" />
          </svg>
        ))}
      </span>
      {word && <span>{name}</span>}
    </span>
  );
};

interface RarityLineProps {
  rarity: Rarity;
  children: React.ReactNode;
  className?: string;
}

export const RarityLine: React.FC<RarityLineProps> = ({ rarity, children, className = '' }) => (
  <span className={`flex flex-wrap items-center gap-x-5 text-small text-ink-3 ${className}`}>
    {children}
    <RarityStars rarity={rarity} word />
  </span>
);
