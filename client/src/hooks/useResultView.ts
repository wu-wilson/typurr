import { useState } from 'react';

import { resultNews } from '../components/Results/kibble';
import { reactionFor } from '../components/Results/reaction';

import { fromAnotherAccount, numbersOf, savedOf } from './useTestResult';
import { usePlayer } from '../store/player';

import { CAST, CAST_BY_ID } from '../constants/cats';

import type { TestResult } from './useTestResult';
import type { KibbleNews } from '../components/Results/kibble';
import type { Reaction } from '../components/Results/reaction';

/** What a result shows beyond its numbers. */
export interface ResultView {
  /** A new best in its combination, which another account signed in since doesn't see. */
  best: boolean;
  reaction: Reaction;
  /** What sits where the kibble goes, or null when nothing does, as for a guest's test once they've signed in. */
  news: KibbleNews | null;
}

/**
 * Works out how the worn cat reacts to a result, whether it's a best, and what sits where its kibble goes.
 * @param result - The result
 * @returns Whether it's a best, the reaction and the kibble news, none of them the typist's once another account is
 *   signed in
 */
export function useResultView(result: TestResult): ResultView {
  const name = usePlayer((state) => (state.worn ? (CAST_BY_ID.get(state.worn)?.name ?? null) : null));
  const sub = usePlayer((state) => state.sub);
  const kibble = usePlayer((state) => state.kibble);
  const left = usePlayer((state) => state.cats.length < CAST.length);
  const hasCat = usePlayer((state) => state.cats.length > 0);
  // Signed out, the line counts toward the typist's next cat, so it keeps whether their account last had one left.
  const [typistLeft, setTypistLeft] = useState(left);
  if (sub !== null && sub === result.sub && left !== typistLeft) setTypistLeft(left);
  const catsLeft = sub === null ? typistLeft : left;
  const foreign = fromAnotherAccount(result, sub);
  const saved = foreign ? null : savedOf(result);
  const { wpm, accuracy } = numbersOf(result);
  // The cat waits on a save, and on another account's result. A test that didn't save is no best.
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
