import { create } from 'zustand';

import { playSound, wakeSounds } from './useSounds';
import { usePlayer } from '../store/player';

import { middleOf } from '../lib/geometry';

import { COUNT_MS } from '../constants/animations';

import type { ScreenPoint } from '../lib/geometry';
import type { Gift } from '../types/api';

interface GiftRevealState {
  gift: Gift | null;
  claiming: boolean;
  failed: number | null;
  held: number | null;
  flight: ScreenPoint | null;
  landing: number | null;
  start: () => void;
  claim: () => Promise<void>;
  fly: (from: ScreenPoint) => void;
  close: () => void;
  land: () => void;
}

const CLOSED = { gift: null, claiming: false, failed: null, held: null, flight: null, landing: null };

let headerGlyph: HTMLElement | null = null;

let landings = 0;

let cardsOpened = 0;

export const useGiftReveal = create<GiftRevealState>((set, get) => ({
  ...CLOSED,
  start: () => {
    const oldest = usePlayer.getState().gifts[0];
    if (get().gift || !oldest) return;
    cardsOpened++;
    set((state) => ({ gift: oldest, failed: null, held: state.held ?? usePlayer.getState().kibble }));
    void get().claim();
  },
  claim: async () => {
    const oldest = usePlayer.getState().gifts[0];
    if (get().claiming || !oldest) return;
    const card = cardsOpened;
    wakeSounds();
    set({ gift: oldest, claiming: true, failed: null });
    const outcome = await usePlayer.getState().claimGift(oldest.id);
    const cardClosed = card !== cardsOpened || !get().gift;
    if (cardClosed) return;
    if (outcome.ok) {
      set({ claiming: false, gift: outcome.gift });
      return;
    }
    set({ claiming: false });
    const { gifts } = usePlayer.getState();
    const stillWaits = gifts.some((gift) => gift.id === oldest.id);
    if (stillWaits) set({ failed: oldest.id });
    else if (gifts.length > 0) void get().claim();
    else get().close();
  },
  fly: (from) => set({ flight: from }),
  close: () => set((state) => ({ gift: null, failed: null, held: state.flight ? state.held : null })),
  land: () => {
    if (get().gift) {
      set({ flight: null });
      return;
    }
    playSound('giftCollect');
    set({ flight: null, held: null, landing: get().held });
    const run = ++landings;
    window.setTimeout(() => {
      if (run === landings) set({ landing: null });
    }, COUNT_MS);
  },
}));

usePlayer.subscribe((state, before) => {
  if (state.sub !== before.sub) useGiftReveal.setState(CLOSED);
});

export function flightTarget(): ScreenPoint | null {
  return middleOf(headerGlyph);
}

export function flightTargetRef(element: HTMLElement | null): (() => void) | undefined {
  if (!element) return undefined;
  headerGlyph = element;
  return () => {
    headerGlyph = null;
  };
}
