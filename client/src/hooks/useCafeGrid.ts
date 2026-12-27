import { useEffect, useMemo } from 'react';

import { useCafeView } from './useCafeView';
import { outFirst, outOf } from './useOutToggle';
import { usePlayer } from '../store/player';

import { CAST, CAST_BY_ID } from '../constants/cats';

import type { CafeFilter } from './useCafeView';

export interface CafeTile {
  kind: 'cat' | 'unmet';
  id: string;
}

let kept: { key: string; order: string[] } | null = null;
let screens = 0;

function matches(id: string, search: string, met: boolean): boolean {
  const cat = CAST_BY_ID.get(id);
  const query = search.trim().toLowerCase();
  const words = cat ? (met ? [cat.name, cat.coat, cat.trait] : [cat.name]) : [];
  return !query || words.some((text) => text.toLowerCase().includes(query));
}

export interface UseCafeGridResult {
  order: string[];
  tiles: CafeTile[];
  counts: Record<CafeFilter, number>;
}

export function useCafeGrid(): UseCafeGridResult {
  const sub = usePlayer((state) => state.sub);
  const cats = usePlayer((state) => state.cats);
  const search = useCafeView((state) => state.search);
  const filter = useCafeView((state) => state.filter);
  const outFilterKeeps = useCafeView((state) => state.outFilterKeeps);
  const draft = useCafeView((state) => state.draft);
  const key = `${sub} ${cats.map((cat) => cat.id).join(' ')}`;
  const fresh = useMemo(() => outFirst(cats), [key]);
  const order = kept?.key === key ? kept.order : fresh;

  useEffect(() => {
    kept = { key, order };
  }, [key, order]);

  useEffect(() => {
    screens += 1;
    return () => {
      screens -= 1;
      window.setTimeout(() => {
        if (screens > 0) return;
        kept = null;
        useCafeView.getState().reset();
      });
    };
  }, []);

  const outIds = outOf(cats);
  const unmet = CAST.filter((cat) => !order.includes(cat.id)).map((cat) => cat.id);
  const counts = { all: CAST.length, out: outIds.length, notMet: unmet.length };
  const shown = draft ? 'all' : filter;
  const query = draft ? '' : search;
  const found = order.filter((id) => matches(id, query, true) && (shown !== 'out' || outIds.includes(id) || outFilterKeeps.includes(id)));
  const unmetFound = shown === 'out' ? [] : unmet.filter((id) => matches(id, query, false));
  const tiles: CafeTile[] = [
    ...(shown === 'notMet' ? [] : found.map((id): CafeTile => ({ kind: 'cat', id }))),
    ...unmetFound.map((id): CafeTile => ({ kind: 'unmet', id })),
  ];
  return { order, tiles, counts };
}
