import { create } from 'zustand';

import { seatsSwapped, seatsWithout } from '../components/Room/cafeLayout';

import { outOf } from './useOutToggle';
import { usePlayer } from '../store/player';

import { SEATS } from '../constants/economy';

/** The cafe grid's three filters: everyone, who's out, and who's left to meet. */
export type CafeFilter = 'all' | 'out' | 'notMet';

/** The swap the last tick made while choosing who's out, and the seats Undo puts back. */
interface CafeSwap {
  cameOut: string;
  wentHome: string;
  before: string[];
}

interface CafeView {
  search: string;
  filter: CafeFilter;
  /** The cats out as the Out filter was picked or choosing ended, which it keeps showing once sent home. */
  outPicked: string[];
  /** Choosing who's out: the seats ticked so far, in order, or null when not choosing. */
  draft: string[] | null;
  /** While choosing with the cafe full, the cat waiting for a seat. */
  waiting: string | null;
  swap: CafeSwap | null;
  /** The cat whose `NotMet` is open in place. */
  notMet: string | null;
}

interface CafeViewState extends CafeView {
  setSearch: (search: string) => void;
  setFilter: (filter: CafeFilter) => void;
  /** Look through all cats: clears the search and the filter in one step. */
  showAll: () => void;
  /** Starts choosing who's out from the seats as they are, with a cat waiting when one asked to come out. */
  choose: (out: string[], waiting?: string | null) => void;
  /** Ticks or unticks a cat, with a cat at home waiting while the cafe is full until unticking anyone swaps them. */
  toggle: (catId: string) => void;
  undo: () => void;
  /** Stops choosing, and returns the seats ticked, or null when nothing was being chosen. */
  finish: (keep: boolean) => string[] | null;
  setNotMet: (catId: string | null) => void;
  /** Back to how the cafe opens, for leaving it. */
  reset: () => void;
}

/** How the cafe opens: everyone showing, nothing searched, nobody being chosen. */
const START: CafeView = { search: '', filter: 'all', outPicked: [], draft: null, waiting: null, swap: null, notMet: null };

/**
 * The account's cats out now.
 * @returns Their ids, in seat order
 */
function outNow(): string[] {
  return outOf(usePlayer.getState().cats);
}

/** The cafe's view: the search, the filter, choosing who's out and `NotMet`, kept outside so a cat's page shares it. */
export const useCafeView = create<CafeViewState>((set, get) => ({
  ...START,
  setSearch: (search) => set({ search }),
  setFilter: (filter) => set({ filter, outPicked: filter === 'out' ? outNow() : [] }),
  showAll: () => set({ search: '', filter: 'all', outPicked: [] }),
  choose: (out, waiting = null) => set({ draft: [...out], waiting, swap: null }),
  toggle: (catId) => {
    const { draft, waiting } = get();
    if (!draft) return;
    const index = draft.indexOf(catId);
    // A cat unticked leaves its seat to the last cat. Any tick but a swap takes the last swap's Undo away, since putting
    // the swap back would undo that tick too.
    if (index >= 0 && waiting) {
      set({ draft: seatsSwapped(draft, catId, waiting), waiting: null, swap: { cameOut: waiting, wentHome: catId, before: draft } });
    } else if (index >= 0) set({ draft: seatsWithout(draft, catId), swap: null });
    else if (catId === waiting) set({ waiting: null, swap: null });
    else if (draft.length < SEATS) set({ draft: [...draft, catId], swap: null });
    else set({ waiting: catId, swap: null });
  },
  undo: () => {
    const { swap } = get();
    if (swap) set({ draft: swap.before, waiting: swap.cameOut, swap: null });
  },
  finish: (keep) => {
    const { draft, filter } = get();
    // The Out filter goes on from the seats ticked when they're kept, or from the seats as they were when not.
    set({ draft: null, waiting: null, swap: null, outPicked: filter === 'out' ? (keep && draft) || outNow() : [] });
    return draft;
  },
  setNotMet: (notMet) => set({ notMet }),
  reset: () => set(START),
}));

// The view holds the account's cats, so a sign in, a sign out or another account in another tab drops the search and
// any seats half chosen. A cat unlocked in another tab or on another device closes its `NotMet`.
usePlayer.subscribe((state, before) => {
  const { notMet, reset, setNotMet } = useCafeView.getState();
  if (state.sub !== before.sub) reset();
  else if (state.cats !== before.cats && state.cats.some((cat) => cat.id === notMet)) setNotMet(null);
});
