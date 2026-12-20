import { useEffect, useRef } from 'react';

import { usePlayer } from '../store/player';

import { keepsKeys } from '../lib/focus';

import type { TypingTest } from './useTypingTest';

/**
 * Routes keys that land outside the typing input to the test, and pauses a running test when the page is hidden.
 * @param test - The test the keys reach
 * @param shown - Whether the test or its results are on screen, which they aren't while the starter boxes' reveal covers
 *   them or their pick takes their place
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
      if (!reachable || event.defaultPrevented || event.isComposing || keepsKeys(document.activeElement)) return;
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
