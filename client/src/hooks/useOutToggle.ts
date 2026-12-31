import { useCallback, useMemo } from 'react';

import { seatsWithout } from '../components/Room/cafeLayout';

import { useChangeLine } from './useChangeLine';
import { usePlayer } from '../store/player';

import { SEATS } from '../constants/economy';

import type { OwnedCat } from '../types/cat';
import type { PlayerState } from '../types/player';

const CHOSEN = 'chosen';

export function outOf(cats: readonly OwnedCat[]): string[] {
  return cats.filter((cat) => cat.out !== null).sort((a, b) => (a.out ?? 0) - (b.out ?? 0)).map((cat) => cat.id);
}

export function outFirst(cats: readonly OwnedCat[]): string[] {
  return [...outOf(cats), ...cats.filter((cat) => cat.out === null).map((cat) => cat.id)];
}

function seatsOf(state: PlayerState): string {
  return outOf(state.cats).join(' ');
}

export function onSeatsChange(listener: () => void): () => void {
  return usePlayer.subscribe((state, before) => {
    if (state.cats !== before.cats && seatsOf(state) !== seatsOf(before)) listener();
  });
}

interface UseOutToggleResult {
  out: string[];
  toggle: (catId: string) => 'changed' | 'full';
  seat: (catIds: string[]) => void;
  failed: string | null;
}

export function useOutToggle(showing?: string): UseOutToggleResult {
  const cats = usePlayer((state) => state.cats);
  const setOut = usePlayer((state) => state.setOut);
  const { failed, send } = useChangeLine(showing, (state, at) => (at === CHOSEN ? seatsOf(state) : String(outOf(state.cats).includes(at))));
  const out = useMemo(() => outOf(cats), [cats]);

  const toggle = useCallback(
    (catId: string): 'changed' | 'full' => {
      if (out.includes(catId)) void send(catId, () => setOut(seatsWithout(out, catId)));
      else if (out.length < SEATS) void send(catId, () => setOut([...out, catId]));
      else return 'full';
      return 'changed';
    },
    [out, setOut, send],
  );

  const seat = useCallback((catIds: string[]) => void send(CHOSEN, () => setOut(catIds)), [setOut, send]);

  return { out, toggle, seat, failed };
}
