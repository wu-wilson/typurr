import React from 'react';

import { Price, ShopCard } from './ShopCard';
import { Button } from '../common/Button';

import { usePlayer } from '../../store/player';

import { CAST } from '../../constants/cats';
import { BOX_COST } from '../../constants/economy';

/** Counts that read better as words in a sentence. Past nine, the figure. */
const WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

/**
 * What the kibble saved up will buy once new cats arrive.
 * @param kibble - The balance
 * @returns The line
 */
function savedLine(kibble: number): string {
  const cats = Math.floor(kibble / BOX_COST);
  if (cats === 0) return 'Saving up for the day new ones arrive.';
  return `Enough for ${WORDS[cats - 1] ?? cats} ${cats === 1 ? 'cat' : 'cats'} the day new ones arrive.`;
}

/**
 * The shop with every cat unlocked, said warmly with no upsell or countdown, and the kibble saved up.
 * @returns The card, with three cats standing on it and the button in its place, switched off
 */
export const AllMet: React.FC = () => {
  const kibble = usePlayer((state) => state.kibble);

  return (
    <ShopCard
      allMet
      left={
        <>
          <h2 className="text-headline max-md:text-[22px]">You've unlocked all {CAST.length}</h2>
          <p className="mt-2 text-pretty text-ui text-ink-2">Every cat is already in your cafe. New ones arrive with updates, and your kibble keeps until then.</p>
          <Button size="lg" full disabled className="mt-[18px] max-md:mt-3.5">
            Nothing new yet
          </Button>
        </>
      }
      right={
        <>
          <h2 className="text-body font-medium max-md:mt-6">Saved up</h2>
          <Price kibble={kibble} />
          <p className="mt-2 text-pretty text-small text-ink-3">{savedLine(kibble)}</p>
        </>
      }
    />
  );
};
