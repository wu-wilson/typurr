import { useEffect, useRef } from 'react';

import { useTouch } from './useTouch';
import { usePlayer } from '../store/player';

import { appInert, isCharacterKey, isInputMethodKey, keepsKeys } from '../lib/focus';

import type { TypingTest } from './useTypingTest';

const LATE_TAP_MS = 500;

const PRESSED_CONTROLS = 'a[href], button, input[type="checkbox"]';

export function useTestKeys(test: TypingTest, shown: boolean): void {
  const quickRestart = usePlayer((state) => state.settings.quickRestart);
  const touch = useTouch();
  const done = test.phase === 'done';
  const latest = useRef({ test, quickRestart, shown });

  useEffect(() => {
    if (!touch || !done) return;
    const dropTap = (event: MouseEvent): void => {
      event.preventDefault();
      event.stopPropagation();
    };
    const stopDropping = (): void => window.removeEventListener('click', dropTap, true);
    window.addEventListener('click', dropTap, true);
    const timer = window.setTimeout(stopDropping, LATE_TAP_MS);
    return () => {
      window.clearTimeout(timer);
      stopDropping();
    };
  }, [touch, done]);

  useEffect(() => {
    latest.current = { test, quickRestart, shown };
  });

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      const { test: current, quickRestart: restartKey, shown: reachable } = latest.current;
      const focused = document.activeElement;
      const isCharacter = isCharacterKey(event);
      const isLetterOnControl = isCharacter && event.key !== ' ' && focused?.matches(PRESSED_CONTROLS);
      const keptByFocus = isLetterOnControl ? appInert() : keepsKeys(focused);
      if (!reachable || event.defaultPrevented || isInputMethodKey(event) || keptByFocus) return;
      const phase = current.phaseRef.current;
      const tabRestarts = event.key === 'Tab' && !event.shiftKey && restartKey === 'tab';
      if (phase === 'done' || phase === 'abandoned') {
        if (isCharacter) event.preventDefault();
        if (!tabRestarts && event.key !== 'Enter') return;
        event.preventDefault();
        current.restart();
      } else if (tabRestarts && phase === 'paused') {
        event.preventDefault();
        current.restart();
      } else if (isCharacter) {
        event.preventDefault();
        if (phase === 'paused') {
          current.resume();
          return;
        }
        current.focusWords();
        current.type(event.key);
      }
    };
    const handleVisibility = (): void => {
      const { test: current } = latest.current;
      const phase = current.phaseRef.current;
      const underWay = phase === 'running' || phase === 'paused';
      if (document.visibilityState !== 'hidden' || !underWay) return;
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
