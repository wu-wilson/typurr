import { useEffect, useRef } from 'react';

import { usePlayer } from '../store/player';

import type { TypingTest } from './useTypingTest';

/** Elements that take keys themselves, so typing doesn't reach the test while one has focus. */
const CONTROLS = 'a[href], button, input, select, textarea, summary, [contenteditable="true"], [role="button"], [role="switch"], [tabindex]:not([tabindex="-1"])';

/** Overlays, which keep every key while focus is inside them. */
const OVERLAYS = '[role="dialog"], [role="menu"]';

/**
 * Whether focus sits on a control or in an overlay, where keys belong to it and not to the test.
 * @param element - The focused element
 * @returns True for a control or anything in an overlay, false for the page, `main` or a heading
 */
function controlHasFocus(element: Element | null): boolean {
  return element instanceof HTMLElement && (element.matches(CONTROLS) || element.closest(OVERLAYS) !== null);
}

/**
 * Routes keys that land outside the typing input to the test, and pauses a running test when the page is hidden.
 * @param test - The test the keys reach
 * @param shown - Whether the test or its results are on screen, which they aren't while onboarding replaces them
 */
export function useTestKeys(test: TypingTest, shown: boolean): void {
  const quickRestart = usePlayer((state) => state.settings.quickRestart);
  const latest = useRef({ test, quickRestart, shown });

  useEffect(() => {
    latest.current = { test, quickRestart, shown };
  });

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      const { test: current, quickRestart: restartKey, shown: reachable } = latest.current;
      if (!reachable || event.defaultPrevented || event.isComposing || controlHasFocus(document.activeElement)) return;
      const phase = current.phaseRef.current;
      const tab = event.key === 'Tab' && !event.shiftKey && restartKey === 'tab';
      const plain = event.key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey;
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
