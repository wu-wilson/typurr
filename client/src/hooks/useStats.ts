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
  sub: string | null;
  loaded: LoadedStats | null;
  loading: boolean;
  error: string | null;
}

interface UseStatsResult extends Omit<StatsLoad, 'sub'> {
  retry: () => void;
}

const NOTHING: StatsLoad = { sub: null, loaded: null, loading: false, error: null };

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
  const [load, setLoad] = useState(() => lastLoads.get(path) ?? NOTHING);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (sub === null || testCount === 0) return;
    let cancelled = false;
    setLoad((current) => ({ sub, loaded: current.sub === sub ? current.loaded : null, loading: true, error: null }));
    readAccount<Stats>(path)
      .then((stats) => {
        if (cancelled) return;
        const landed = { sub, loaded: { kind, range, testCount, stats }, loading: false, error: null };
        if (stats.testCount > 0) lastLoads.set(path, landed);
        setLoad(landed);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        lastLoads.delete(path);
        setLoad({ sub, loaded: null, loading: false, error: toUserMessage(err, "Stats didn't load.") });
      });
    return () => {
      cancelled = true;
    };
  }, [sub, path, testCount, today, attempt]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);
  const { loaded, loading, error } = load.sub === sub ? load : { ...NOTHING, loading: sub !== null && testCount > 0 };

  return { loaded, loading, error, retry };
}
