import React from 'react';

import type { Rarity } from '../../constants/cats';

/** Each rarity's stars and fixed color, which the worn cat never changes. */
const STARS: Record<Rarity, { count: number; color: string; word: string }> = {
  common: { count: 1, color: 'text-rar-common', word: 'Common' },
  rare: { count: 2, color: 'text-rar-rare', word: 'Rare' },
  legendary: { count: 3, color: 'text-rar-legendary', word: 'Legendary' },
};

/**
 * A rarity's word, which a tile's stars leave to its spoken name.
 * @param rarity - The rarity
 * @returns The word, like Rare
 */
export function rarityWord(rarity: Rarity): string {
  return STARS[rarity].word;
}

interface RarityStarsProps {
  rarity: Rarity;
  /** 11px on Cafe tiles, 12px everywhere else. */
  size?: 11 | 12;
  /** Names the rarity 6px after the stars, wherever there's room. Without it, the rarity is read aloud only. */
  word?: boolean;
}

/**
 * A rarity as flat stars in its own fixed color, the one colored mark: one common, two rare, three legendary.
 * @param props - The rarity, the stars' size and whether the word shows
 * @returns The stars, always with the word, on screen or for screen readers
 */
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
      <span className={word ? '' : 'sr-only'}>{name}</span>
    </span>
  );
};

interface RarityLineProps {
  rarity: Rarity;
  /** What leads the line: the cat's coat, or Locked. */
  children: React.ReactNode;
  /** Classes, like a margin or centering. */
  className?: string;
}

/**
 * A cat's line under its name: its coat, or Locked, then its rarity's stars and word.
 * @param props - The rarity, what leads the line, and classes
 * @returns The line, which wraps as two units, so a long coat stays whole and the stars drop under it
 */
export const RarityLine: React.FC<RarityLineProps> = ({ rarity, children, className = '' }) => (
  <span className={`flex flex-wrap items-center gap-x-5 text-small text-ink-3 ${className}`}>
    {children}
    <RarityStars rarity={rarity} word />
  </span>
);
