import { useEffect } from 'react';

import { useGiftReveal } from './useGiftReveal';
import { useMediaQuery } from './useMediaQuery';
import { useUi } from '../store/ui';

import { isFocusLost } from '../lib/focus';

import type { OnboardingStage } from './useOnboarding';
import type { TypingTest } from './useTypingTest';

/**
 * Gives the typing input focus whenever a test is ready and nothing sits over it.
 * @param test - The test
 * @param shown - Whether the test is on screen and uncovered, which it isn't while the test sheet or the starter boxes'
 *   reveal covers it or their pick takes its place
 * @param phone - Whether it's in a phone's layout, whose switch at 768px swaps the controls around the words
 * @param stage - The onboarding's stage, whose shelf takes its buttons with it as it moves on
 */
export function useTestFocus(test: TypingTest, shown: boolean, phone: boolean, stage: OnboardingStage): void {
  // Only with a keyboard and a mouse, since on a phone only a tap on the words may bring up the keyboard.
  const keyboard = useMediaQuery('(hover: hover) and (pointer: fine)');
  const menuOpen = useUi((state) => state.menuOpen);
  const giftOpen = useGiftReveal((state) => state.gift !== null);
  const { inputRef, phase, run } = test;
  const ready = keyboard && shown && !menuOpen && !giftOpen && phase === 'ready';

  // As the test becomes ready, on load, after a restart or a pick, or as the menu, a gift's card, a phone's test sheet
  // or the starter boxes' reveal or pick closes, focus comes to the words from wherever it was.
  useEffect(() => {
    if (ready) inputRef.current?.focus({ preventScroll: true });
  }, [ready, inputRef]);

  // A new test takes focus from the page, but not from the bars around it, as when a turn brings a new default test.
  useEffect(() => {
    if (ready && (isFocusLost() || document.activeElement?.closest('main'))) inputRef.current?.focus({ preventScroll: true });
  }, [ready, run.id, inputRef]);

  // Focus that went with a control that's gone, as the other layout swapped it out or the shelf's onboarding moved on
  // like Halfway's Start typing, comes back to the words.
  useEffect(() => {
    if (ready && isFocusLost()) inputRef.current?.focus({ preventScroll: true });
  }, [phone, stage, ready, inputRef]);
}
