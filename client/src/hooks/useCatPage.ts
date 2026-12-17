import { useCallback, useEffect, useMemo, useState } from 'react';

import { readAccount, usePlayer } from '../store/player';

import { toUserMessage } from '../lib/api';

import { CAST_BY_ID } from '../constants/cats';

import type { CatPage } from '../types/api';

/** Where one cat's load stands. */
interface CatLoad {
  /** The account and the cat it's for, as `sub/id`. */
  key: string;
  together: CatPage | null;
  /** Why tests and best together didn't load, in the player's words. */
  error: string | null;
}

/** Result of {@link useCatPage}. */
interface UseCatPageResult {
  /** When the cat was met and its box, from the account at once. Null for a cat not met. */
  met: { metAt: string; box: number } | null;
  /** Tests and best together, null until they load and after a load that didn't work. */
  together: CatPage | null;
  /** Why tests and best together didn't load, in the player's words, or null. */
  error: string | null;
  /** Loads tests and best together again, after they didn't load. */
  retry: () => void;
}

/**
 * Loads one cat's page: when and in which box you met, then tests and best together from `GET /api/cats/:id`.
 * @param id - The cat's id from the route. A cat not met, and so every cat for a guest, loads nothing
 * @returns The page in two parts, why the second didn't load, and a retry
 */
export function useCatPage(id: string): UseCatPageResult {
  const sub = usePlayer((state) => state.sub);
  const cats = usePlayer((state) => state.cats);
  const testCount = usePlayer((state) => state.testCount);
  const [load, setLoad] = useState<CatLoad | null>(null);
  const [attempt, setAttempt] = useState(0);

  const met = useMemo(() => {
    const box = cats.findIndex((cat) => cat.id === id);
    return box < 0 ? null : { metAt: cats[box].metAt, box: box + 1 };
  }, [cats, id]);
  const isMet = met !== null;
  const key = `${sub}/${id}`;

  // Again each time a test saves. A load that didn't work drops the figures, since they may no longer hold.
  useEffect(() => {
    if (!isMet) return;
    let cancelled = false;
    setLoad((current) => ({ key, together: current?.key === key ? current.together : null, error: null }));
    readAccount<CatPage>(`/api/cats/${encodeURIComponent(id)}`)
      .then((page) => {
        if (!cancelled) setLoad({ key, together: page, error: null });
      })
      .catch((err: unknown) => {
        const error = toUserMessage(err, `Your tests with ${CAST_BY_ID.get(id)?.name ?? id} didn't load.`);
        if (!cancelled) setLoad({ key, together: null, error });
      });
    return () => {
      cancelled = true;
    };
  }, [key, id, isMet, testCount, attempt]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);
  // Each cat's figures belong to it and its account alone, so another cat or account never shows the last one's.
  const mine = isMet && load?.key === key ? load : null;

  return { met, together: mine?.together ?? null, error: mine?.error ?? null, retry };
}
