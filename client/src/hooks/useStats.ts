import { useCallback, useEffect, useState } from 'react';

import { useToday } from './useToday';
import { readAccount, usePlayer } from '../store/player';

import { toUserMessage } from '../lib/api';

import type { Stats, StatsRange } from '../types/api';
import type { TestKind } from '../types/test';

interface LoadedStats {
  kind: TestKind;
  range: StatsRange;
  stats: Stats;
}

interface StatsLoad {
  sub: string | null;
  loaded: LoadedStats | null;
  loading: boolean;
  error: string | null;
}

interface UseStatsResult extends Omit<StatsLoad, 'sub'> {
  retry: () => void;
}

const NOTHING: StatsLoad = { sub: null, loaded: null, loading: false, error: null };

export function useStats(kind: TestKind, range: StatsRange): UseStatsResult {
  const sub = usePlayer((state) => state.sub);
  const testCount = usePlayer((state) => state.testCount);
  const today = useToday();
  const [load, setLoad] = useState<StatsLoad>(NOTHING);
  const [attempt, setAttempt] = useState(0);
  const { mode, length, punctuation, numbers } = kind;

  useEffect(() => {
    if (sub === null || testCount === 0) return;
    let cancelled = false;
    setLoad((current) => ({ sub, loaded: current.sub === sub ? current.loaded : null, loading: true, error: null }));
    const query = new URLSearchParams({ mode, length: String(length), punctuation: String(punctuation), numbers: String(numbers), range });
    readAccount<Stats>(`/api/stats?${query}`)
      .then((stats) => {
        if (!cancelled) setLoad({ sub, loaded: { kind: { mode, length, punctuation, numbers }, range, stats }, loading: false, error: null });
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoad({ sub, loaded: null, loading: false, error: toUserMessage(err, "Stats didn't load.") });
      });
    return () => {
      cancelled = true;
    };
  }, [sub, mode, length, punctuation, numbers, range, testCount, today, attempt]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);
  const { loaded, loading, error } = load.sub === sub ? load : { ...NOTHING, loading: sub !== null && testCount > 0 };

  return { loaded, loading, error, retry };
}
