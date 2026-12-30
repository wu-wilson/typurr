import { useCallback, useEffect, useState } from 'react';

import { useToday } from './useToday';
import { readAccount, usePlayer } from '../store/player';

import { toUserMessage } from '../lib/api';

import type { Stats, StatsRange } from '../types/api';
import type { TestKind } from '../types/test';

interface LoadedStats {
  kind: TestKind;
  range: StatsRange;
  testCount: number;
  stats: Stats;
}

interface StatsLoad {
  loaded: LoadedStats | null;
  loading: boolean;
  error: string | null;
}

interface UseStatsResult extends StatsLoad {
  retry: () => void;
}

const lastLoads = new Map<string, StatsLoad>();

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
  const [load, setLoad] = useState(() => lastLoads.get(key) ?? null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (testCount === 0) return;
    let cancelled = false;
    setLoad((current) => ({ loaded: current?.loaded ?? null, loading: true, error: null }));
    readAccount<Stats>(path)
      .then((stats) => {
        if (cancelled) return;
        const landed = { loaded: { kind, range, testCount, stats }, loading: false, error: null };
        if (stats.testCount > 0) lastLoads.set(key, landed);
        setLoad(landed);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        lastLoads.delete(key);
        setLoad({ loaded: null, loading: false, error: toUserMessage(err, "Stats didn't load.") });
      });
    return () => {
      cancelled = true;
    };
  }, [key, path, testCount, today, attempt]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);
  const { loaded, loading, error } = load ?? { loaded: null, loading: testCount > 0, error: null };

  return { loaded, loading, error, retry };
}
