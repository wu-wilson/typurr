import { useEffect } from 'react';

import { useGiftReveal } from './useGiftReveal';
import { useMediaQuery } from './useMediaQuery';
import { useUi } from '../store/ui';

import { isFocusLost } from '../lib/focus';

import type { OnboardingStage } from './useOnboarding';
import type { TypingTest } from './useTypingTest';

export function useTestFocus(test: TypingTest, shown: boolean, phone: boolean, stage: OnboardingStage): void {
  const keyboard = useMediaQuery('(hover: hover) and (pointer: fine)');
  const menuOpen = useUi((state) => state.menuOpen);
  const giftOpen = useGiftReveal((state) => state.gift !== null);
  const { inputRef, phase, run } = test;
  const ready = keyboard && shown && !menuOpen && !giftOpen && phase === 'ready';

  useEffect(() => {
    if (ready) inputRef.current?.focus({ preventScroll: true });
  }, [ready, inputRef]);

  useEffect(() => {
    const focusOutsideBars = isFocusLost() || document.activeElement?.closest('main');
    if (ready && focusOutsideBars) inputRef.current?.focus({ preventScroll: true });
  }, [ready, run.id, inputRef]);

  useEffect(() => {
    if (ready && isFocusLost()) inputRef.current?.focus({ preventScroll: true });
  }, [phone, stage, ready, inputRef]);
}
