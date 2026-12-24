import { useEffect, useRef } from 'react';

import { useTouch } from './useTouch';
import { usePlayer } from '../store/player';

import { appInert, isCharacterKey, isInputMethodKey, keepsKeys } from '../lib/focus';

import type { TypingTest } from './useTypingTest';

/** How long (ms) after a test ends a tap still counts as one meant for a phone's keyboard. */
const LATE_TAP_MS = 500;

/** Controls worked by a press, which take Space, Enter and Tab but no letters. */
const PRESSED = 'a[href], button, input[type="checkbox"]';

/**
 * Routes keys pressed outside the typing input to the test, pauses it as the page hides and drops late taps.
 * @param test - The test the keys reach
 * @param shown - Whether the test or its results are on screen, which they aren't while the starter boxes' reveal covers
 *   them or their pick takes their place
 */
export function useTestKeys(test: TypingTest, shown: boolean): void {
  const quickRestart = usePlayer((state) => state.settings.quickRestart);
  const touch = useTouch();
  const done = test.phase === 'done';
  const latest = useRef({ test, quickRestart, shown });

  // A phone's keyboard drops as the test ends, so a finger still typing lands on what was under it, like Next test or the
  // tab bar, which would take the results away. A guest's are kept nowhere else.
  useEffect(() => {
    if (!touch || !done) return;
    const drop = (event: MouseEvent): void => {
      event.preventDefault();
      event.stopPropagation();
    };
    const stop = (): void => window.removeEventListener('click', drop, true);
    window.addEventListener('click', drop, true);
    const timer = window.setTimeout(stop, LATE_TAP_MS);
    return () => {
      window.clearTimeout(timer);
      stop();
    };
  }, [touch, done]);

  useEffect(() => {
    latest.current = { test, quickRestart, shown };
  });

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      const { test: current, quickRestart: restartKey, shown: reachable } = latest.current;
      const focused = document.activeElement;
      const plain = isCharacterKey(event);
      // Focus can rest on what was pressed, like the account button as its menu closes, or Punctuation on a tablet with a
      // keyboard. A letter typed there is still the test's.
      const kept = plain && event.key !== ' ' && focused?.matches(PRESSED) ? appInert() : keepsKeys(focused);
      if (!reachable || event.defaultPrevented || isInputMethodKey(event) || kept) return;
      const phase = current.phaseRef.current;
      const tab = event.key === 'Tab' && !event.shiftKey && restartKey === 'tab';
      // On results or a test left alone Enter, or Tab with Quick restart on, starts the next test. That Tab restarts a
      // paused test too, and anywhere else moves focus. A character resumes a paused test, untyped, or gives a ready one
      // focus and is typed.
      if (phase === 'done' || phase === 'abandoned') {
        // A character still arriving from the test does nothing, so a last space can't scroll the page.
        if (plain) event.preventDefault();
        if (!tab && event.key !== 'Enter') return;
        event.preventDefault();
        current.restart();
      } else if (tab && phase === 'paused') {
        event.preventDefault();
        current.restart();
      } else if (plain) {
        event.preventDefault();
        if (phase === 'paused') {
          current.resume();
          return;
        }
        current.focusWords();
        current.type(event.key);
      }
    };
    // As the page hides, a test under way pauses, if the window's blur hasn't already, and lets go of focus, so a phone's
    // keyboard stays down until a tap picks it up.
    const handleVisibility = (): void => {
      const { test: current } = latest.current;
      const phase = current.phaseRef.current;
      if (document.visibilityState !== 'hidden' || (phase !== 'running' && phase !== 'paused')) return;
      current.pause();
      current.inputRef.current?.blur();
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);
}
