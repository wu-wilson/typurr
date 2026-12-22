import { useCallback, useMemo } from 'react';

import { seatsWithout } from '../components/Room/cafeLayout';

import { useChangeLine } from './useChangeLine';
import { usePlayer } from '../store/player';

import { SEATS } from '../constants/economy';

import type { OwnedCat } from '../types/cat';
import type { PlayerState } from '../types/player';

/** What a failed change names when it came from choosing who's out rather than one cat's Out box. */
const CHOSEN = 'chosen';

/**
 * The cats out, in seat order.
 * @param cats - The account's cats
 * @returns Their ids
 */
export function outOf(cats: readonly OwnedCat[]): string[] {
  return cats.filter((cat) => cat.out !== null).sort((a, b) => (a.out ?? 0) - (b.out ?? 0)).map((cat) => cat.id);
}

/**
 * The cats out first, in seat order, then the rest.
 * @param cats - The account's cats, in the order they were met
 * @returns Their ids, the cats at home in the order they were met
 */
export function outFirst(cats: readonly OwnedCat[]): string[] {
  return [...outOf(cats), ...cats.filter((cat) => cat.out === null).map((cat) => cat.id)];
}

/**
 * The seats as one string, which a line about them holds to.
 * @param state - The account
 * @returns The cats out, in seat order
 */
function seatsOf(state: PlayerState): string {
  return outOf(state.cats).join(' ');
}

/**
 * Listens for the seats changing from anywhere, as a cat comes out, goes home or moves, or a change is put back.
 * @param listener - Called on each change
 * @returns Stops listening
 */
export function onSeatsChange(listener: () => void): () => void {
  return usePlayer.subscribe((state, before) => {
    if (state.cats !== before.cats && seatsOf(state) !== seatsOf(before)) listener();
  });
}

/** Result of {@link useOutToggle}. */
interface UseOutToggleResult {
  /** The cats out in the cafe, in seat order. */
  out: string[];
  /** Brings a cat out or sends it home. A ninth cat stays home, and the result says the cafe was full. */
  toggle: (catId: string) => 'changed' | 'full';
  /** Seats the cats chosen, in order, as Done does after choosing who's out. */
  seat: (catIds: string[]) => void;
  /** The cat whose change didn't save, or {@link CHOSEN} after choosing who's out, or null. It's back as it was. */
  failed: string | null;
}

/**
 * Brings cats out into the cafe and sends them home, one at a time from a cat's page or all at once after choosing.
 * @param showing - The cat a cat's page shows now, so a tick that fails once it shows another leaves its line to the page
 * @returns The cats out, the toggle, the seating, and where a change the server didn't take came from, whose line shows
 *   there until the seats change
 */
export function useOutToggle(showing?: string): UseOutToggleResult {
  const cats = usePlayer((state) => state.cats);
  const setOut = usePlayer((state) => state.setOut);
  const { failed, send } = useChangeLine(showing, seatsOf);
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
