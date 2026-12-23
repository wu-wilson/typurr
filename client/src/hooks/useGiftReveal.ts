import { create } from 'zustand';

import { playSound, wakeSounds } from './useSounds';
import { usePlayer } from '../store/player';

import { middleOf } from '../lib/geometry';

import { COUNT_MS } from '../constants/animations';

import type { ScreenPoint } from '../lib/geometry';
import type { Gift } from '../types/api';

interface GiftRevealState {
  /** The card is open, from the message's Open until it closes. */
  open: boolean;
  /** The gift on the card, from the moment it's opened, with its claim going out alongside. */
  gift: Gift | null;
  /** The claim for the gift on the card is out, so a press can't collect it yet. */
  claiming: boolean;
  /** The gift whose claim didn't go through, while it still waits. */
  failed: number | null;
  /** The balance the header shows while gifts open and the last one flies to it: the one before the first opened. */
  held: number | null;
  /** Where the kibble glyph left the card for the header, while it flies. */
  flight: ScreenPoint | null;
  /** The balance the header counts up from as the glyph lands, until the count is done. */
  landing: number | null;
  /** Opens the card at once on the oldest gift waiting, holding the header at the balance before it, and claims it. */
  start: () => void;
  /** Puts the oldest gift waiting on the card and claims it: the first, the next one, or one that didn't go through. */
  claim: () => Promise<void>;
  /** Sends the glyph from the card to the header, as the card closes. */
  fly: (from: ScreenPoint) => void;
  /** Closes the card. With no glyph flying, the header shows the balance at once. */
  close: () => void;
  /** The glyph is in: the header counts up to the balance. */
  land: () => void;
}

/** Where the reveal starts for a new session, with nothing open or flying. */
const CLOSED = { open: false, gift: null, claiming: false, failed: null, held: null, flight: null, landing: null };

/** The header's kibble glyph, where the flight lands, while it's on screen. */
let target: HTMLElement | null = null;

/** The landing's count on its way, so a new one takes over its end. */
let landed = 0;

/** Counts the cards opened, so a claim answered once its card has closed lands on no card, not even the next. */
let opened = 0;

/** The gift reveal: the card while gifts open, and the glyph that carries them to the header's kibble. */
export const useGiftReveal = create<GiftRevealState>((set, get) => ({
  ...CLOSED,
  start: () => {
    const oldest = usePlayer.getState().gifts[0];
    if (get().open || !oldest) return;
    opened++;
    set((state) => ({ open: true, gift: oldest, failed: null, held: state.held ?? usePlayer.getState().kibble }));
    void get().claim();
  },
  claim: async () => {
    const oldest = usePlayer.getState().gifts[0];
    if (get().claiming || !oldest) return;
    const card = opened;
    wakeSounds();
    // The gift plays at once with its claim going out alongside, and a press collects it only once the claim is in.
    set({ gift: oldest, claiming: true, failed: null });
    const outcome = await usePlayer.getState().claimGift(oldest.id);
    // A session that ended meanwhile closed the card, and its answer changes nothing, then or on a card opened since.
    if (card !== opened || !get().open) return;
    if (outcome.ok) {
      set({ claiming: false, gift: outcome.gift });
      return;
    }
    // A gift taken back leaves the list as the account is read again, and the card goes on to the next gift waiting, or
    // closes with nothing to open.
    set({ claiming: false });
    const { gifts } = usePlayer.getState();
    if (gifts.some((gift) => gift.id === oldest.id)) set({ failed: oldest.id });
    else if (gifts.length > 0) void get().claim();
    else get().close();
  },
  fly: (from) => set({ flight: from }),
  close: () => set((state) => ({ open: false, gift: null, failed: null, held: state.flight ? state.held : null })),
  land: () => {
    // A card opened again meanwhile keeps the header held, and its own close counts everything in.
    if (get().open) {
      set({ flight: null });
      return;
    }
    playSound('giftCollect');
    set({ flight: null, held: null, landing: get().held });
    const run = ++landed;
    window.setTimeout(() => {
      if (run === landed) set({ landing: null });
    }, COUNT_MS);
  },
}));

// The gifts belong to an account, so a sign in or out closes the card and lets go of the header's count.
usePlayer.subscribe((state, before) => {
  if (state.sub !== before.sub) useGiftReveal.setState(CLOSED);
});

/**
 * Where the glyph flies to: the header's kibble glyph's middle.
 * @returns The point, or null while no header shows kibble
 */
export function flightTarget(): ScreenPoint | null {
  return middleOf(target);
}

/**
 * Makes the header's kibble glyph the flight's target while it's on screen, as its callback ref.
 * @param element - The glyph as it mounts
 * @returns Lets it go as it unmounts, unless another took its place first, as a layout switch's bar does
 */
export function flightTargetRef(element: HTMLElement | null): (() => void) | undefined {
  if (!element) return undefined;
  target = element;
  return () => {
    if (target === element) target = null;
  };
}
