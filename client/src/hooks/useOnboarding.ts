import { useEffect } from 'react';
import { create } from 'zustand';

import { wakeSounds } from './useSounds';
import { usePlayer } from '../store/player';
import { useUi } from '../store/ui';

import { STARTER_BOXES } from '../constants/economy';

import type { OwnedCat } from '../types/cat';
import type { BoxOutcome } from '../types/player';

const GRAY_LOOK = 'gray';

interface OnboardingState {
  revealing: boolean;
  turn: number;
  box: number;
  left: number;
  cat: string | null;
  stuck: boolean;
  picking: boolean;
  later: boolean;
  asking: boolean;
  meet: () => void;
  ask: (asking: boolean) => void;
  reveal: () => void;
  next: () => void;
  stop: () => void;
  pick: () => void;
  finish: () => void;
  wait: () => void;
}

const FRESH = { revealing: false, cat: null, stuck: false, picking: false, later: false, asking: false };

let sending: Promise<BoxOutcome> | null = null;

let starterScreens = 0;

let meetOnLanding = false;

export function startersOf(cats: readonly OwnedCat[]): string[] {
  return cats.filter((cat) => cat.starterSlot !== null).map((cat) => cat.id);
}

export const useOnboarding = create<OnboardingState>((set, get) => {
  const open = async (): Promise<void> => {
    wakeSounds();
    const alreadyOpening = get().revealing && get().cat === null && !get().stuck;
    if (alreadyOpening) return;
    const { turn, stuck } = get();
    const { cats, startersLeft } = usePlayer.getState();
    const isSameBox = stuck || sending !== null;
    const place = isSameBox ? {} : { turn: turn + 1, box: startersOf(cats).length + 1, left: startersLeft - 1 };
    set({ revealing: true, ...place, cat: null, stuck: false });
    sending ??= usePlayer.getState().openBox('starter');
    const request = sending;
    const outcome = await request;
    if (sending === request) sending = null;
    if (!outcome.ok) {
      if (outcome.reason === 'stale') return;
      if (usePlayer.getState().startersLeft > 0) set({ stuck: true });
      else if (get().revealing) get().stop();
      return;
    }
    const { id, starterSlot } = outcome.cat;
    const box = starterSlot ?? get().box;
    const { cats: met, startersLeft: after } = usePlayer.getState();
    const isCounted = met.some((cat) => cat.id === id);
    set({ cat: id, box, left: Math.min(STARTER_BOXES - box, isCounted ? after : after - 1) });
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

usePlayer.subscribe((state, before) => {
  if (state.sub === before.sub) {
    if (state.startersLeft < useOnboarding.getState().left) useOnboarding.setState({ left: state.startersLeft });
    return;
  }
  sending = null;
  const { asking, reveal } = useOnboarding.getState();
  useUi.getState().setPreviewCat(null);
  useOnboarding.setState(FRESH);
  const signedInHere = before.signInStatus === 'signingIn';
  const opensBoxes = asking && (signedInHere || document.visibilityState === 'visible') && state.auth === 'signedIn' && state.startersLeft > 0;
  meetOnLanding = opensBoxes && signedInHere && starterScreens === 0;
  if (opensBoxes && starterScreens > 0) reveal();
});

export function forgetMeetOnLanding(): void {
  meetOnLanding = false;
}

function stopOnceScreensAreGone(): void {
  queueMicrotask(() => {
    if (starterScreens === 0 && useOnboarding.getState().revealing) useOnboarding.getState().stop();
  });
}

export function useStarterScreen(): void {
  useEffect(() => {
    starterScreens++;
    if (meetOnLanding) {
      meetOnLanding = false;
      useOnboarding.getState().reveal();
    }
    return () => {
      starterScreens--;
      stopOnceScreensAreGone();
    };
  }, []);
}

export type OnboardingStage = 'reveal' | 'welcome' | 'halfway' | 'pick' | null;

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
