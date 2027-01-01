import React from 'react';

import { Held } from './ShopCard';
import { RarityStars } from '../common/RarityStars';

import type { Rarity } from '../../constants/cats';
import type { ByRarity } from '../../types/api';

const RARITIES: Rarity[] = ['common', 'rare', 'legendary'];

function areCurrent(odds: ByRarity, rarities: Rarity[]): boolean {
  return rarities.reduce((sum, rarity) => sum + odds[rarity], 0) === 100;
}

interface OddsProps {
  odds: ByRarity | null;
  left: ByRarity;
}

export const Odds: React.FC<OddsProps> = ({ odds, left }) => {
  const unmet = RARITIES.filter((rarity) => left[rarity] > 0);
  const ready = odds !== null && areCurrent(odds, unmet);
  const rarities = ready ? unmet.filter((rarity) => odds[rarity] > 0) : unmet;
  const note = <p className="mt-3 text-pretty text-label text-ink-3">Never a cat you already have. {left.common + left.rare + left.legendary} still out there.</p>;

  return (
    <>
      <h2 className="text-body font-medium max-md:sr-only">The odds</h2>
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
