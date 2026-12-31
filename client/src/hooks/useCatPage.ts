import { useCallback, useEffect, useMemo, useState } from 'react';

import { readAccount, usePlayer } from '../store/player';

import { toUserMessage } from '../lib/api';

import { catName } from '../constants/cats';

import type { CatStats } from '../types/api';

interface CatLoad {
  id: string;
  together: CatStats | null;
  error: string | null;
}

interface UseCatPageResult {
  met: { metAt: string; box: number } | null;
  together: CatStats | null;
  error: string | null;
  retry: () => void;
}

export function useCatPage(id: string): UseCatPageResult {
  const cats = usePlayer((state) => state.cats);
  const testCount = usePlayer((state) => state.testCount);
  const [load, setLoad] = useState<CatLoad | null>(null);
  const [attempt, setAttempt] = useState(0);

  const met = useMemo(() => {
    const box = cats.findIndex((cat) => cat.id === id);
    return box < 0 ? null : { metAt: cats[box].metAt, box: box + 1 };
  }, [cats, id]);
  const isMet = met !== null;

  useEffect(() => {
    if (!isMet) return;
    let cancelled = false;
    setLoad((current) => ({ id, together: current?.id === id ? current.together : null, error: null }));
    readAccount<CatStats>(`/api/cats/${encodeURIComponent(id)}`)
      .then((page) => {
        if (!cancelled) setLoad({ id, together: page, error: null });
      })
      .catch((err: unknown) => {
        const error = toUserMessage(err, `Your tests with ${catName(id)} didn't load.`);
        if (!cancelled) setLoad({ id, together: null, error });
      });
    return () => {
      cancelled = true;
    };
  }, [id, isMet, testCount, attempt]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);
  const mine = isMet && load?.id === id ? load : null;

  return { met, together: mine?.together ?? null, error: mine?.error ?? null, retry };
}
