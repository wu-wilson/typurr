import { useState } from 'react';

import { outcomeOf } from '../components/Challenge/outcome';
import { rematchNews } from '../components/Challenge/rematchNews';
import { resultNews } from '../components/Results/kibble';
import { reactionFor } from '../components/Results/reaction';

import { fromAnotherAccount, numbersOf, savedOf } from './useTestResult';
import { usePlayer } from '../store/player';

import { CAST, catName } from '../constants/cats';

import type { TestResult } from './useTestResult';
import type { Outcome } from '../components/Challenge/outcome';
import type { RematchNews } from '../components/Challenge/rematchNews';
import type { ResultNews } from '../components/Results/kibble';
import type { Reaction } from '../components/Results/reaction';

export interface ResultView {
  outcome: Outcome | null;
  rematch: RematchNews | null;
  wpm: number;
  accuracy: number;
  best: boolean;
  reaction: Reaction;
  news: ResultNews | null;
}

export function useResultView(result: TestResult | null): ResultView | null {
  const name = usePlayer((state) => (state.worn ? catName(state.worn) : null));
  const sub = usePlayer((state) => state.sub);
  const kibble = usePlayer((state) => state.kibble);
  const hasCatsLeft = usePlayer((state) => state.cats.length < CAST.length);
  const hasCat = usePlayer((state) => state.cats.length > 0);
  const [typistHasCatsLeft, setTypistHasCatsLeft] = useState(hasCatsLeft);
  if (sub !== null && sub === result?.sub && hasCatsLeft !== typistHasCatsLeft) setTypistHasCatsLeft(hasCatsLeft);
  if (!result) return null;

  const catsLeft = sub === null ? typistHasCatsLeft : hasCatsLeft;
  const foreign = fromAnotherAccount(result, sub);
  const saved = foreign ? null : savedOf(result);
  const outcome = outcomeOf(result, sub);
  const { wpm, accuracy } = outcome?.challenge.you ?? numbersOf(result);
  let best: boolean | null = saved ? saved.record.best : null;
  if (!saved && !foreign && result.save.status !== 'saving') best = false;

  return {
    outcome,
    rematch: rematchNews(result, sub),
    wpm,
    accuracy,
    best: best === true && outcome?.note !== 'earlier',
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
