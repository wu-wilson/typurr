import { useState } from 'react';

import { useAccountRead } from './useAccountRead';
import { useToday } from './useToday';
import { usePlayer } from '../store/player';

import type { Stats, StatsRange } from '../types/api';
import type { TestKind } from '../types/test';

interface LoadedStats {
  kind: TestKind;
  range: StatsRange;
  testCount: number;
  stats: Stats;
}

interface UseStatsResult {
  loaded: LoadedStats | null;
  loading: boolean;
  error: string | null;
  retry: () => void;
}

const lastLoads = new Map<string, LoadedStats>();

usePlayer.subscribe((state, before) => {
  if (state.sub !== before.sub) lastLoads.clear();
});

export function useStats(kind: TestKind, range: StatsRange): UseStatsResult {
  const sub = usePlayer((state) => state.sub);
  const testCount = usePlayer((state) => state.testCount);
  const today = useToday();
  const { mode, length, punctuation, numbers } = kind;
  const path = `/api/stats?${new URLSearchParams({ mode, length: String(length), punctuation: String(punctuation), numbers: String(numbers), range })}`;
  const key = `${sub} ${path}`;
  const [loaded, setLoaded] = useState(() => lastLoads.get(key) ?? null);
  const { loading, error, retry } = useAccountRead<Stats>(testCount > 0 ? path : null, [testCount, today], "Stats didn't load.", (stats) => {
    const answer = stats && { kind, range, testCount, stats };
    if (!answer) lastLoads.delete(key);
    else if (answer.stats.testCount > 0) lastLoads.set(key, answer);
    setLoaded(answer);
  });

  return { loaded, loading, error, retry };
}
