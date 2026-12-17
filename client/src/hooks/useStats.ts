import { useCallback, useEffect, useState } from 'react';

import { readAccount, usePlayer } from '../store/player';

import { toUserMessage } from '../lib/api';

import type { Stats, StatsRange } from '../types/api';
import type { TestKind } from '../types/test';

/** An answer with the combination and range it covers, which trail the filters while the next load runs. */
interface LoadedStats {
  kind: TestKind;
  range: StatsRange;
  stats: Stats;
}

/** A load of the stats for one account. */
interface StatsLoad {
  /** The account it's for, so another account never sees it. */
  sub: string | null;
  /** The last answer, kept while the next loads. Null before the first, after a load that didn't work, and for a guest. */
  loaded: LoadedStats | null;
  loading: boolean;
  error: string | null;
}

/** Result of {@link useStats}. */
interface UseStatsResult extends Omit<StatsLoad, 'sub'> {
  /** Loads again, after a load that didn't work, clearing its error at once. */
  retry: () => void;
}

const NOTHING: StatsLoad = { sub: null, loaded: null, loading: false, error: null };

/**
 * Loads one combination's stats over a range from `GET /api/stats`.
 * @param kind - The mode, length, punctuation and numbers
 * @param range - The local days the stats cover, in the account's zone
 * @returns The last answer with what it covers, loading and error state, and a retry
 */
export function useStats(kind: TestKind, range: StatsRange): UseStatsResult {
  const sub = usePlayer((state) => state.sub);
  const testCount = usePlayer((state) => state.testCount);
  const [load, setLoad] = useState<StatsLoad>(NOTHING);
  const [attempt, setAttempt] = useState(0);
  const { mode, length, punctuation, numbers } = kind;

  // Loads again each time a test saves or the account changes. A guest, or an account before its first test, has none.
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
        // The last answer goes too, since it may no longer hold.
        if (!cancelled) setLoad({ sub, loaded: null, loading: false, error: toUserMessage(err, "Stats didn't load.") });
      });
    return () => {
      cancelled = true;
    };
  }, [sub, mode, length, punctuation, numbers, range, testCount, attempt]);

  const retry = useCallback(() => {
    setLoad((current) => ({ ...current, loading: true, error: null }));
    setAttempt((count) => count + 1);
  }, []);
  // An account's stats are loading from its first render with a test, before the effect starts the request.
  const { loaded, loading, error } = load.sub === sub ? load : { ...NOTHING, loading: sub !== null && testCount > 0 };

  return { loaded, loading, error, retry };
}
