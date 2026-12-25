import React from 'react';

import { Held } from './ShopCard';
import { RarityStars } from '../common/RarityStars';

import type { Rarity } from '../../constants/cats';
import type { ByRarity } from '../../types/api';

const RARITIES: Rarity[] = ['common', 'rare', 'legendary'];

interface OddsProps {
  /** The shop's odds, in whole percent, or null while it loads, when the rows hold their place. */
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
  // The last odds hold while the shop loads again, unless the cat just met was the last of its rarity. The rest share
  // its odds from then on, so the old ones no longer add up, and the rows wait for the new.
  const ready = odds !== null && rarities.reduce((sum, rarity) => sum + odds[rarity], 0) === 100;
  const note = <p className="mt-3 text-pretty text-label text-ink-3">Never a cat you already have. {left.common + left.rare + left.legendary} still out there.</p>;

  return (
    <>
      <h2 className="text-body font-medium max-md:sr-only">The odds</h2>
      {/* While the shop loads the names hold their rows' height unseen. */}
      <dl aria-hidden={ready ? undefined : true} className="mt-2.5">
        {rarities.map((rarity) => (
          <div key={rarity} className="flex min-h-10 flex-wrap content-center items-baseline gap-x-2 border-b border-line-soft text-body text-ink-2">
            <dt className={ready ? '' : 'invisible'}>
              <RarityStars rarity={rarity} word />
            </dt>
            <dd className="ml-auto font-mono text-odds text-ink">{ready && `${odds[rarity]}%`}</dd>
          </div>
        ))}
      </dl>
      {ready ? (
        note
      ) : (
        <Held line={note}>
          <span aria-hidden="true" className="mt-0.5 block h-3.5 w-[240px] max-w-full rounded-xs bg-wash" />
        </Held>
      )}
    </>
  );
};
