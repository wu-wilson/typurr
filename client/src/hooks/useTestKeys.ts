import { useEffect, useEffectEvent, useRef } from 'react';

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

  const handleKeyDown = useEffectEvent((event: KeyboardEvent): void => {
    const focused = document.activeElement;
    const plain = isCharacterKey(event);
    const isLetterOnControl = plain && event.key !== ' ' && focused?.matches(PRESSED);
    const kept = isLetterOnControl ? appInert() : keepsKeys(focused);
    if (!shown || event.defaultPrevented || isInputMethodKey(event) || kept) return;
    const phase = test.phaseRef.current;
    const tab = event.key === 'Tab' && !event.shiftKey && quickRestart === 'tab';
    if (phase === 'done' || phase === 'abandoned') {
      if (plain) event.preventDefault();
      if (!tab && event.key !== 'Enter') return;
      event.preventDefault();
      test.restart();
    } else if (tab && phase === 'paused') {
      event.preventDefault();
      test.restart();
    } else if (plain) {
      event.preventDefault();
      if (phase === 'paused') {
        test.resume();
        return;
      }
      test.focusWords();
      test.type(event.key);
    }
  });

  const handleVisibility = useEffectEvent((): void => {
    const phase = test.phaseRef.current;
    if (document.visibilityState !== 'hidden' || (phase !== 'running' && phase !== 'paused')) return;
    test.pause();
    test.inputRef.current?.blur();
  });

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);
}
