import { useCallback, useEffect, useMemo, useState } from 'react';

import { keepForAccount } from '../store/kept';
import { readAccount, usePlayer } from '../store/player';

import { toUserMessage } from '../lib/api';

import { catName } from '../constants/cats';

import type { CatPage } from '../types/api';

interface CatLoad {
  key: string;
  together: CatPage | null;
  error: string | null;
}

interface UseCatPageResult {
  met: { metAt: string; box: number } | null;
  together: CatPage | null;
  error: string | null;
  retry: () => void;
}

const lastLoads = keepForAccount<CatLoad>();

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

  useEffect(() => {
    if (!isMet) return;
    let cancelled = false;
    setLoad(null);
    readAccount<CatPage>(`/api/cats/${encodeURIComponent(id)}`)
      .then((together) => {
        if (cancelled) return;
        const landed = { key, together, error: null };
        lastLoads.set(key, landed);
        setLoad(landed);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        lastLoads.delete(key);
        setLoad({ key, together: null, error: toUserMessage(err, `Your tests with ${catName(id)} didn't load.`) });
      });
    return () => {
      cancelled = true;
    };
  }, [key, id, isMet, testCount, attempt]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);
  const current = load?.key === key ? load : lastLoads.get(key);
  const mine = isMet ? current : null;

  return { met, together: mine?.together ?? null, error: mine?.error ?? null, retry };
}
