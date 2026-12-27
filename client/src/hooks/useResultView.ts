import { useState } from 'react';

import { resultNews } from '../components/Results/kibble';
import { reactionFor } from '../components/Results/reaction';

import { fromAnotherAccount, numbersOf, savedOf } from './useTestResult';
import { usePlayer } from '../store/player';

import { CAST, catName } from '../constants/cats';

import type { TestResult } from './useTestResult';
import type { KibbleNews } from '../components/Results/kibble';
import type { Reaction } from '../components/Results/reaction';

export interface ResultView {
  best: boolean;
  reaction: Reaction;
  news: KibbleNews | null;
}

export function useResultView(result: TestResult): ResultView {
  const name = usePlayer((state) => (state.worn ? catName(state.worn) : null));
  const sub = usePlayer((state) => state.sub);
  const kibble = usePlayer((state) => state.kibble);
  const left = usePlayer((state) => state.cats.length < CAST.length);
  const hasCat = usePlayer((state) => state.cats.length > 0);
  const [typistLeft, setTypistLeft] = useState(left);
  if (sub !== null && sub === result.sub && left !== typistLeft) setTypistLeft(left);
  const catsLeft = sub === null ? typistLeft : left;
  const foreign = fromAnotherAccount(result, sub);
  const saved = foreign ? null : savedOf(result);
  const { wpm, accuracy } = numbersOf(result);
  let best: boolean | null = saved ? saved.record.best : null;
  if (!saved && !foreign && result.save.status !== 'saving') best = false;

  return {
    best: best === true,
    reaction: reactionFor({
      name,
      best,
      wpm,
      accuracy,
      previousBest: saved?.previousBest ?? null,
    }),
    news: resultNews(result, sub, kibble, catsLeft, hasCat),
  };
}
