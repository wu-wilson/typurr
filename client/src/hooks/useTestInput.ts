import { useEffect, useLayoutEffect, useRef } from 'react';

import { usePlayer } from '../store/player';

import { caretToEnd, isCharacterKey, isInputMethodKey } from '../lib/focus';

import type { TypingTest } from './useTypingTest';

const BACKSPACE_SENTINEL = ' ';

const NO_BEFOREINPUT = '';

const FIREFOX = navigator.userAgent.includes('Firefox');

const CARET_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown']);

interface UseTestInputResult {
  onInput: (event: React.FormEvent<HTMLInputElement>) => void;
  onKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => void;
  onBlur: () => void;
  onSelect: (event: React.SyntheticEvent<HTMLInputElement>) => void;
  onPaste: (event: React.ClipboardEvent<HTMLInputElement>) => void;
  onCompositionStart: () => void;
  onCompositionEnd: (event: React.CompositionEvent<HTMLInputElement>) => void;
}

export function useTestInput(test: TypingTest): UseTestInputResult {
  const quickRestart = usePlayer((state) => state.settings.quickRestart);
  const composing = useRef<number | null>(null);
  const change = useRef(NO_BEFOREINPUT);
  const { inputRef, phaseRef, run, type, back, touch, pause, resume, restart } = test;
  const attempt = (): string => run.engine.session.typed.at(-1) ?? '';

  const sync = (): void => {
    const input = inputRef.current;
    if (!input || composing.current === run.id) return;
    composing.current = null;
    const expected = BACKSPACE_SENTINEL + attempt();
    if (input.value !== expected) input.value = expected;
    caretToEnd(input);
  };

  useLayoutEffect(sync);

  // Chrome's `input` event calls a plain Backspace right after a word delete another word delete. Its `beforeinput` doesn't.
  useEffect(() => {
    const handleBeforeInput = (event: InputEvent): void => {
      change.current = event.inputType;
    };
    window.addEventListener('beforeinput', handleBeforeInput);
    return () => window.removeEventListener('beforeinput', handleBeforeInput);
  }, []);

  const handleInput = (event: React.FormEvent<HTMLInputElement>): void => {
    const input = event.currentTarget;
    const { value } = input;
    const word = attempt();
    const inputType = change.current;
    change.current = NO_BEFOREINPUT;
    const safariClearsComposition = inputType === 'deleteCompositionText' && composing.current !== null;
    if (safariClearsComposition) return;
    const whole = inputType === 'deleteWordBackward';
    if (phaseRef.current === 'paused') {
      if (value.length > BACKSPACE_SENTINEL.length + word.length && document.hasFocus() && document.activeElement === input) resume();
    } else if (whole || !value.startsWith(BACKSPACE_SENTINEL)) {
      const clearsWord = whole || word.length > 0;
      back(clearsWord);
    } else {
      let next = value.slice(BACKSPACE_SENTINEL.length);
      if (composing.current !== null) [next] = next.split(/\p{Zs}/u);
      let same = 0;
      while (same < next.length && same < word.length && next[same] === word[same]) same++;
      for (let count = word.length - same; count > 0; count--) back(false);
      if (next.length > same) type(next.slice(same));
    }
    sync();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>): void => {
    if (isInputMethodKey(event.nativeEvent)) {
      touch();
      return;
    }
    if (event.key === 'Tab' && !event.shiftKey && quickRestart === 'tab') {
      event.preventDefault();
      restart();
      return;
    }
    if (event.key === 'Tab') {
      pause();
      return;
    }
    if (phaseRef.current === 'paused' && isCharacterKey(event)) {
      event.preventDefault();
      resume();
      return;
    }
    if (event.key === 'Enter' && phaseRef.current === 'abandoned') {
      event.preventDefault();
      restart();
      return;
    }
    if ((CARET_KEYS.has(event.key) && !event.altKey) || event.key === 'Enter') event.preventDefault();
    touch();
  };

  const handleSelect = (event: React.SyntheticEvent<HTMLInputElement>): void => {
    const input = event.currentTarget;
    // Firefox for Android selects the text a keyboard replaces or deletes, then sends a keydown before it does either.
    const keyboardReplaces = FIREFOX && event.nativeEvent.type === 'keydown' && input.selectionStart !== input.selectionEnd;
    if (!keyboardReplaces) caretToEnd(input);
  };

  return {
    onInput: handleInput,
    onKeyDown: handleKeyDown,
    onBlur: pause,
    onSelect: handleSelect,
    onPaste: (event) => event.preventDefault(),
    onCompositionStart: () => {
      if (phaseRef.current !== 'paused') composing.current = run.id;
    },
    onCompositionEnd: (event) => {
      composing.current = null;
      handleInput(event);
    },
  };
}
