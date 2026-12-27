import { useEffect, useLayoutEffect, useRef } from 'react';

import { usePlayer } from '../store/player';

import { caretToEnd, isCharacterKey, isInputMethodKey } from '../lib/focus';

import type { TypingTest } from './useTypingTest';

const BACKSPACE_SENTINEL = ' ';

const ANY_SPACE = /\p{Zs}/u;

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
  const composingIn = useRef<number | null>(null);
  const changeType = useRef('');
  const { inputRef, phaseRef, run, type, back, touch, pause, resume, restart } = test;
  const typedWord = (): string => run.engine.session.typed.at(-1) ?? '';

  const sync = (): void => {
    const input = inputRef.current;
    if (!input || composingIn.current === run.id) return;
    composingIn.current = null;
    const expected = BACKSPACE_SENTINEL + typedWord();
    if (input.value !== expected) input.value = expected;
    caretToEnd(input);
  };

  useLayoutEffect(sync);

  // Chrome's `input` event calls a plain Backspace right after a word delete another word delete. Its `beforeinput` doesn't.
  useEffect(() => {
    const handleBeforeInput = (event: InputEvent): void => {
      changeType.current = event.inputType;
    };
    window.addEventListener('beforeinput', handleBeforeInput);
    return () => window.removeEventListener('beforeinput', handleBeforeInput);
  }, []);

  const handleInput = (event: React.FormEvent<HTMLInputElement>): void => {
    const input = event.currentTarget;
    const { value } = input;
    const word = typedWord();
    const inputType = changeType.current;
    changeType.current = '';
    const safariClearsComposition = inputType === 'deleteCompositionText' && composingIn.current !== null;
    if (safariClearsComposition) return;
    const wholeWord = inputType === 'deleteWordBackward';
    if (phaseRef.current === 'paused') {
      const gainedText = value.length > BACKSPACE_SENTINEL.length + word.length;
      const stillFocused = document.hasFocus() && document.activeElement === input;
      if (gainedText && stillFocused) resume();
    } else if (wholeWord || !value.startsWith(BACKSPACE_SENTINEL)) {
      const clearsWord = wholeWord || word.length > 0;
      back(clearsWord ? 'word' : 'letter');
    } else {
      let next = value.slice(BACKSPACE_SENTINEL.length);
      if (composingIn.current !== null) [next] = next.split(ANY_SPACE);
      let same = 0;
      while (same < next.length && same < word.length && next[same] === word[same]) same++;
      for (let count = word.length - same; count > 0; count--) back('letter');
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
    const movesCaret = CARET_KEYS.has(event.key) && !event.altKey;
    if (movesCaret || event.key === 'Enter') event.preventDefault();
    touch();
  };

  return {
    onInput: handleInput,
    onKeyDown: handleKeyDown,
    onBlur: pause,
    onSelect: (event) => caretToEnd(event.currentTarget),
    onPaste: (event) => event.preventDefault(),
    onCompositionStart: () => {
      if (phaseRef.current !== 'paused') composingIn.current = run.id;
    },
    onCompositionEnd: (event) => {
      composingIn.current = null;
      handleInput(event);
    },
  };
}
