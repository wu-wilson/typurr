import React from 'react';

import { Held } from './ShopCard';
import { RarityStars } from '../common/RarityStars';

import type { Rarity } from '../../constants/cats';
import type { ByRarity } from '../../types/api';

const RARITIES: Rarity[] = ['common', 'rare', 'legendary'];

interface OddsProps {
  /** The odds the roll uses, in whole percent, or null while the shop loads, when the rows hold their place. */
  odds: ByRarity | null;
  /** Cats not met yet, per rarity. */
  left: ByRarity;
}

/**
 * The odds in plain numbers, never behind an icon: each rarity left with the percentage the roll uses, and no repeats.
 * @param props - The odds, and the cats left of each rarity
 * @returns The odds, under a heading a phone keeps for screen readers alone
 */
export const Odds: React.FC<OddsProps> = ({ odds, left }) => {
  // A rarity that's all unlocked has none left to show.
  const rarities = RARITIES.filter((rarity) => left[rarity] > 0);
  const note = <p className="mt-3 text-label text-ink-3">Never a cat you already have. {left.common + left.rare + left.legendary} still out there.</p>;

  return (
    <>
      <h2 className="text-body font-medium max-md:sr-only">The odds</h2>
      {odds ? (
        <>
          <dl className="mt-2.5">
            {rarities.map((rarity) => (
              <div key={rarity} className="grid h-10 grid-cols-[1fr_auto] content-center items-baseline border-b border-line-soft text-body text-ink-2">
                <dt>
                  <RarityStars rarity={rarity} word />
                </dt>
                <dd className="font-mono text-odds text-ink">{odds[rarity]}%</dd>
              </div>
            ))}
          </dl>
          {note}
        </>
      ) : (
        <>
          <div aria-hidden="true" className="mt-2.5">
            {rarities.map((rarity) => (
              <div key={rarity} className="h-10 border-b border-line-soft" />
            ))}
          </div>
          <Held line={note}>
            <span aria-hidden="true" className="mt-0.5 block h-3.5 w-[240px] max-w-full rounded-xs bg-wash" />
          </Held>
        </>
      )}
    </>
  );
};
