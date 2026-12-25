import { useEffect } from 'react';
import { create } from 'zustand';

import { wakeSounds } from './useSounds';
import { usePlayer } from '../store/player';
import { useUi } from '../store/ui';

import { STARTER_BOXES } from '../constants/economy';

import type { OwnedCat } from '../types/cat';
import type { BoxOutcome } from '../types/player';

/** A look id that isn't a cat, which `useTheme` paints as the gray look. */
const GRAY_LOOK = 'gray';

interface OnboardingState {
  /** The starter reveal is open, over whichever screen started it. */
  revealing: boolean;
  /** Counts the boxes opened here, so each gets a reveal of its own, which a stuck one tried again keeps. */
  turn: number;
  /** Which starter box is opening, 1 to 3. */
  box: number;
  /** The starter boxes that can still open after this one, fewer once another tab opens one or every cat is met. */
  left: number;
  /** The cat in it, once known. */
  cat: string | null;
  /** The box didn't open, as when the connection dropped. The cat is safe inside. */
  stuck: boolean;
  /** The starter boxes are done and the player is picking who sits with them, until Start typing. */
  picking: boolean;
  /** Start typing was chosen halfway, so the boxes left wait until the next visit. */
  later: boolean;
  /** A guest was asked to sign in before the boxes open, so they open if the guest signs in on a screen that shows them. */
  asking: boolean;
  /** Unlock your first cat: opens the boxes, or asks a guest to sign in first. */
  meet: () => void;
  /** Sets whether signing in opens the boxes, while a line asking a guest to sign in for them shows. */
  ask: (asking: boolean) => void;
  /** Opens the starter reveal and its next box. Before the first cat the page stays gray until it's out. */
  reveal: () => void;
  /** Opens the next box, or tries the stuck one again. */
  next: () => void;
  /** Closes the reveal, keeping the boxes left and the worn look. */
  stop: () => void;
  /** Closes the reveal after the last starter box and moves on to the pick. */
  pick: () => void;
  /** Ends onboarding after the pick. */
  finish: () => void;
  /** Sets the boxes left aside for this visit. */
  wait: () => void;
}

/** Where onboarding starts for a new session, with nothing open. */
const FRESH = { revealing: false, cat: null, stuck: false, picking: false, later: false, asking: false };

/** The starter box on its way, which a reveal that closes and opens again before it answers waits for. */
let sending: Promise<BoxOutcome> | null = null;

/** How many screens that show the starter reveal are mounted. */
let screens = 0;

/** A guest's Unlock your first cat, signed in from this tab where no reveal shows, for the page it lands on to open. */
let meetOnLanding = false;

/**
 * The cats the starter boxes held.
 * @param cats - The account's cats, in the order they were met
 * @returns Their ids, in the order the boxes opened
 */
export function startersOf(cats: readonly OwnedCat[]): string[] {
  return cats.filter((cat) => cat.starterSlot !== null).map((cat) => cat.id);
}

/** The starter boxes' flow, shared by the test screen, the empty cafe and the shop before the first cat. */
export const useOnboarding = create<OnboardingState>((set, get) => {
  /**
   * Opens the next starter box, one at a time.
   * @returns Resolves once the box has answered, never rejecting, since a failed box shows its own line
   */
  const open = async (): Promise<void> => {
    wakeSounds();
    if (get().revealing && get().cat === null && !get().stuck) return;
    const { turn, stuck } = get();
    const { cats, startersLeft } = usePlayer.getState();
    // Each box takes the next starter slot, so the boxes opened count it. A stuck one, or one still on its way, keeps its
    // place, since it may have opened with its answer lost, and the account may count its cat by now.
    const place = stuck || sending ? {} : { turn: turn + 1, box: startersOf(cats).length + 1, left: startersLeft - 1 };
    set({ revealing: true, ...place, cat: null, stuck: false });
    // A box still on its way from a reveal that closed, as Back does, is waited for rather than asked for twice, so an
    // earlier answer never lands on the later reveal.
    sending ??= usePlayer.getState().openBox('starter');
    const request = sending;
    const outcome = await request;
    if (sending === request) sending = null;
    if (!outcome.ok) {
      // The box belongs to the session that opened it, so once that session has ended its stale answer is dropped.
      if (outcome.reason === 'stale') return;
      // Once another tab or device has opened every starter box or met every cat, the reveal closes on the cats met
      // there. The store reads the account again before it answers that no box can open, so its count follows the
      // server's.
      if (usePlayer.getState().startersLeft > 0) set({ stuck: true });
      else if (get().revealing) get().stop();
      return;
    }
    // The answer says which box it was, since another device may have opened this one's slot meanwhile. What's left is the
    // boxes past it, or fewer once the account counts one of those open or every cat met. The account leaves this cat out
    // until the reveal shows it.
    const { id, starterSlot } = outcome.cat;
    const box = starterSlot ?? get().box;
    const { cats: met, startersLeft: after } = usePlayer.getState();
    set({ cat: id, box, left: Math.min(STARTER_BOXES - box, met.some((cat) => cat.id === id) ? after : after - 1) });
  };

  const reveal = (): void => {
    if (usePlayer.getState().worn === null) useUi.getState().setPreviewCat(GRAY_LOOK);
    void open();
  };

  return {
    ...FRESH,
    turn: 0,
    box: 1,
    left: STARTER_BOXES - 1,
    meet: () => {
      // A guest's boxes open once the sign in lands, with no press of their own to start the audio in.
      wakeSounds();
      if (usePlayer.getState().auth === 'signedIn') reveal();
      else set({ asking: true });
    },
    ask: (asking) => set({ asking }),
    reveal,
    next: () => void open(),
    stop: () => {
      useUi.getState().setPreviewCat(null);
      set({ revealing: false });
    },
    pick: () => {
      useUi.getState().setPreviewCat(null);
      set({ revealing: false, picking: true });
    },
    finish: () => {
      useUi.getState().setPreviewCat(null);
      set({ picking: false });
    },
    wait: () => set({ later: true }),
  };
});

// The boxes belong to an account, so a sign in or out starts onboarding over, and a guest who was asked to sign in for
// the boxes sees them open as soon as they do, on a screen that shows the reveal, in the tab they signed in from or
// one on screen. Signed in from this tab elsewhere, the page the sign in lands on opens them if it shows them. Signed in
// anywhere else, as in a tab in the background, the boxes wait for Unlock your first cat as for any new account, so
// none opens out of sight.
usePlayer.subscribe((state, before) => {
  if (state.sub === before.sub) {
    // A box opened in another tab no longer waits after the one on screen, which goes on to the pick once none is left.
    if (state.startersLeft < useOnboarding.getState().left) useOnboarding.setState({ left: state.startersLeft });
    return;
  }
  sending = null;
  const { asking, reveal } = useOnboarding.getState();
  useUi.getState().setPreviewCat(null);
  useOnboarding.setState(FRESH);
  const own = before.signInStatus === 'signingIn';
  const meet = asking && (own || document.visibilityState === 'visible') && state.auth === 'signedIn' && state.startersLeft > 0;
  meetOnLanding = meet && own && screens === 0;
  if (meet && screens > 0) reveal();
});

/** Lets a guest's Unlock your first cat go once the page its sign in lands on has opened any boxes it shows. */
export function signInLanded(): void {
  meetOnLanding = false;
}

/** Counts a screen showing the starter reveal while it's mounted, and opens the boxes a sign in asked for. */
export function useStarterScreen(): void {
  useEffect(() => {
    screens++;
    if (meetOnLanding) {
      meetOnLanding = false;
      useOnboarding.getState().reveal();
    }
    return () => {
      screens--;
      // When the last one goes with the reveal open, as the browser's Back to another page can do, the reveal closes as
      // Esc closes it, so the page left wears the worn cat's look. That waits for the page's change to be done, so a
      // screen that takes this one's place keeps the reveal open.
      queueMicrotask(() => {
        if (screens === 0 && useOnboarding.getState().revealing) useOnboarding.getState().stop();
      });
    };
  }, []);
}

/** What onboarding shows: the reveal over everything, the three boxes on a first visit, the boxes left, or the pick. */
export type OnboardingStage = 'reveal' | 'welcome' | 'halfway' | 'pick' | null;

/**
 * Which part of onboarding the test screen shows, as `<Onboarding />` unless results take the test's place.
 * @returns The stage: on the words card's shelf for `welcome`, `halfway` and `reveal`, and in the test's place for `pick`
 *   until Start typing. Null once onboarding is over or set aside. A guest, with no box open, always gets `welcome`
 */
export function useOnboardingStage(): OnboardingStage {
  const revealing = useOnboarding((state) => state.revealing);
  const picking = useOnboarding((state) => state.picking);
  const later = useOnboarding((state) => state.later);
  const startersLeft = usePlayer((state) => state.startersLeft);
  if (revealing) return 'reveal';
  if (picking) return 'pick';
  if (later || startersLeft <= 0) return null;
  return startersLeft === STARTER_BOXES ? 'welcome' : 'halfway';
}
