import { useState } from 'react';

import { useAccountRead } from './useAccountRead';
import { usePlayer } from '../store/player';

import { catName } from '../constants/cats';

import type { CatStats } from '../types/api';

interface CatLoad {
  id: string;
  together: CatStats | null;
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
  const [load, setLoad] = useState<CatLoad>({ id, together: null });
  if (load.id !== id) setLoad({ id, together: null });

  const box = cats.findIndex((cat) => cat.id === id);
  const met = box < 0 ? null : { metAt: cats[box].metAt, box: box + 1 };
  const path = met && `/api/cats/${encodeURIComponent(id)}`;
  const { error, retry } = useAccountRead<CatStats>(path, [testCount], `Your tests with ${catName(id)} didn't load.`, (together) => setLoad({ id, together }));

  return { met, together: load.together, error, retry };
}
