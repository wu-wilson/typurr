import { useEffect, useMemo } from 'react';

import { useCafeView } from './useCafeView';
import { usePlayer } from '../store/player';

import { CAST, CAST_BY_ID } from '../constants/cats';

import type { OwnedCat } from '../types/cat';

/** A tile in the grid: a cat you've met, or one you haven't, shown by name over its silhouette. */
export interface CafeTile {
  kind: 'cat' | 'unmet';
  id: string;
}

/** The order the cafe last opened with, kept while it stays open so tiles never jump under the pointer. */
let kept: { key: string; order: string[] } | null = null;
/** Cafe screens mounted, so the kept order and the view go once the player leaves the cafe. */
let screens = 0;

/**
 * Out cats first, in seat order, then the rest by when they were met.
 * @param cats - The account's cats
 * @returns Their ids, in that order
 */
function freshOrder(cats: readonly OwnedCat[]): string[] {
  const out = cats.filter((cat) => cat.out !== null).sort((a, b) => (a.out ?? 0) - (b.out ?? 0));
  return [...out, ...cats.filter((cat) => cat.out === null)].map((cat) => cat.id);
}

/**
 * Whether a cat matches a search: a met cat by name, coat or trait, and a locked one by the name its tile shows.
 * @param id - The cat's id in the cast
 * @param search - What was searched
 * @param met - Whether the cat is met
 * @returns True when it matches, or when nothing was searched
 */
function matches(id: string, search: string, met: boolean): boolean {
  const cat = CAST_BY_ID.get(id);
  const query = search.trim().toLowerCase();
  const words = cat ? (met ? [cat.name, cat.coat, cat.trait] : [cat.name]) : [];
  return !query || words.some((text) => text.toLowerCase().includes(query));
}

/** Result of {@link useCafeGrid}. */
export interface UseCafeGridResult {
  /** Every met cat in the grid's order, which previous and next follow. */
  order: string[];
  /** The tiles the search and filter leave, or every tile while choosing who's out. */
  tiles: CafeTile[];
  counts: { all: number; out: number; notMet: number };
}

/**
 * The cafe grid's tiles: out cats first, then the rest, then each locked cat in the cast's order.
 * @returns The order, set as the cafe opens and held while it stays open so ticking Out never moves a tile, the tiles
 *   the search and the filter leave, and each filter's count
 */
export function useCafeGrid(): UseCafeGridResult {
  const sub = usePlayer((state) => state.sub);
  const cats = usePlayer((state) => state.cats);
  const search = useCafeView((state) => state.search);
  const filter = useCafeView((state) => state.filter);
  const outPicked = useCafeView((state) => state.outPicked);
  const draft = useCafeView((state) => state.draft);
  const key = `${sub} ${cats.map((cat) => cat.id).join(' ')}`;
  // The order follows who's met, not who's out, so it's worked out again only when a cat arrives or another account,
  // even one with the very same cats, signs in.
  const fresh = useMemo(() => freshOrder(cats), [key]);
  const order = kept?.key === key ? kept.order : fresh;

  useEffect(() => {
    kept = { key, order };
  }, [key, order]);

  useEffect(() => {
    screens += 1;
    return () => {
      screens -= 1;
      // Leaving the cafe sets aside its order, its search and filter, and anything left half chosen, as Esc would.
      window.setTimeout(() => {
        if (screens > 0) return;
        kept = null;
        useCafeView.getState().reset();
      });
    };
  }, []);

  const outIds = draft ?? cats.filter((cat) => cat.out !== null).map((cat) => cat.id);
  const unmet = CAST.filter((cat) => !order.includes(cat.id)).map((cat) => cat.id);
  const counts = { all: CAST.length, out: outIds.length, notMet: unmet.length };
  // Choosing shows every tile, whatever the search and the filter.
  const shown = draft ? 'all' : filter;
  const query = draft ? '' : search;
  // The Out filter keeps a cat sent home until the filter changes, or choosing ends and it shows the seats chosen.
  const found = order.filter((id) => matches(id, query, true) && (shown !== 'out' || outIds.includes(id) || outPicked.includes(id)));
  const unmetFound = shown === 'out' ? [] : unmet.filter((id) => matches(id, query, false));
  const tiles: CafeTile[] = [
    ...(shown === 'notMet' ? [] : found.map((id): CafeTile => ({ kind: 'cat', id }))),
    ...unmetFound.map((id): CafeTile => ({ kind: 'unmet', id })),
  ];
  return { order, tiles, counts };
}
