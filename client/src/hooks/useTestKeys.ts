import { useEffect, useRef } from 'react';

import { useTouch } from './useTouch';
import { usePlayer } from '../store/player';

import { appInert, isCharacterKey, isInputMethodKey, keepsKeys } from '../lib/focus';

import type { TypingTest } from './useTypingTest';

const LATE_TAP_MS = 500;

const PRESSED = 'a[href], button, input[type="checkbox"]';

export function useTestKeys(test: TypingTest, shown: boolean): void {
  const quickRestart = usePlayer((state) => state.settings.quickRestart);
  const touch = useTouch();
  const done = test.phase === 'done';
  const practicing = test.run.practiceLetters !== null;
  const wasPracticing = useRef(practicing);
  const latest = useRef({ test, quickRestart, shown });

  useEffect(() => {
    const practiceEnded = wasPracticing.current && !practicing;
    wasPracticing.current = practicing;
    if (!practiceEnded && !(touch && done)) return;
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
  }, [touch, done, practicing]);

  useEffect(() => {
    latest.current = { test, quickRestart, shown };
  });

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      const { test: current, quickRestart: restartKey, shown: reachable } = latest.current;
      const focused = document.activeElement;
      const plain = isCharacterKey(event);
      const isLetterOnControl = plain && event.key !== ' ' && focused?.matches(PRESSED);
      const kept = isLetterOnControl ? appInert() : keepsKeys(focused);
      if (!reachable || event.defaultPrevented || isInputMethodKey(event) || kept) return;
      const phase = current.phaseRef.current;
      const tab = event.key === 'Tab' && !event.shiftKey && restartKey === 'tab';
      if (phase === 'done' || phase === 'abandoned') {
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
