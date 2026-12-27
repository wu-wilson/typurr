import { create } from 'zustand';

import { seatsSwapped, seatsWithout } from '../components/Room/cafeLayout';

import { outOf } from './useOutToggle';
import { usePlayer } from '../store/player';

import { SEATS } from '../constants/economy';

export type CafeFilter = 'all' | 'out' | 'notMet';

interface CafeSwap {
  cameOut: string;
  wentHome: string;
  before: string[];
}

interface CafeView {
  search: string;
  filter: CafeFilter;
  outFilterKeeps: string[];
  draft: string[] | null;
  waiting: string | null;
  swap: CafeSwap | null;
  notMet: string | null;
}

interface CafeViewState extends CafeView {
  setSearch: (search: string) => void;
  setFilter: (filter: CafeFilter) => void;
  showAll: () => void;
  choose: (out: string[], waiting?: string | null) => void;
  toggle: (catId: string) => void;
  undo: () => void;
  finish: (keep: boolean) => string[] | null;
  setNotMet: (catId: string | null) => void;
  reset: () => void;
}

const START: CafeView = { search: '', filter: 'all', outFilterKeeps: [], draft: null, waiting: null, swap: null, notMet: null };

function outNow(): string[] {
  return outOf(usePlayer.getState().cats);
}

export const useCafeView = create<CafeViewState>((set, get) => ({
  ...START,
  setSearch: (search) => set({ search }),
  setFilter: (filter) => set({ filter, outFilterKeeps: filter === 'out' ? outNow() : [] }),
  showAll: () => set({ search: '', filter: 'all', outFilterKeeps: [] }),
  choose: (out, waiting = null) => set({ draft: [...out], waiting, swap: null }),
  toggle: (catId) => {
    const { draft, waiting } = get();
    if (!draft) return;
    const index = draft.indexOf(catId);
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
    set({ draft: null, waiting: null, swap: null, outFilterKeeps: filter === 'out' ? (keep && draft) || outNow() : [] });
    return draft;
  },
  setNotMet: (notMet) => set({ notMet }),
  reset: () => set(START),
}));

usePlayer.subscribe((state, before) => {
  const { notMet, reset, setNotMet } = useCafeView.getState();
  if (state.sub !== before.sub) reset();
  else if (state.cats !== before.cats && state.cats.some((cat) => cat.id === notMet)) setNotMet(null);
});
