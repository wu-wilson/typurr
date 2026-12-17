import { useEffect } from 'react';

import { useMediaQuery } from './useMediaQuery';
import { useUi } from '../store/ui';

import { isFocusLost } from '../lib/focus';

import type { TypingTest } from './useTypingTest';

/**
 * Gives the typing input focus whenever a test is ready and nothing sits over it.
 * @param test - The test
 * @param shown - Whether the test is on screen and uncovered, which it isn't while the starter boxes' reveal or pick
 *   replaces it or the test sheet covers it
 * @param phone - Whether it's in a phone's layout, whose switch at 768px swaps the controls around the words
 */
export function useTestFocus(test: TypingTest, shown: boolean, phone: boolean): void {
  // Only with a keyboard and a mouse, since on a phone only a tap on the words may bring up the keyboard.
  const keyboard = useMediaQuery('(hover: hover) and (pointer: fine)');
  const menuOpen = useUi((state) => state.menuOpen);
  const { inputRef, phase, run } = test;
  const ready = keyboard && shown && !menuOpen && phase === 'ready';

  // As the test becomes ready, on load, after a restart or a pick, or as the menu, a phone's test sheet or the starter
  // boxes' reveal or pick closes, focus comes to the words from wherever it was.
  useEffect(() => {
    if (ready) inputRef.current?.focus({ preventScroll: true });
  }, [ready, inputRef]);

  // A new test takes focus from the page, but not from the bars around it, as when a turn brings a new default test.
  useEffect(() => {
    if (ready && (isFocusLost() || document.activeElement?.closest('main'))) inputRef.current?.focus({ preventScroll: true });
  }, [ready, run.id, inputRef]);

  // Focus that went with a control the other layout swapped out comes back to the words.
  useEffect(() => {
    if (ready && isFocusLost()) inputRef.current?.focus({ preventScroll: true });
  }, [phone, ready, inputRef]);
}
