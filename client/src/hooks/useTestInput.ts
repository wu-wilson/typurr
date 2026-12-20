import { useLayoutEffect, useRef } from 'react';

import { usePlayer } from '../store/player';

import { caretToEnd } from '../lib/focus';

import type { TypingTest } from './useTypingTest';

/** Always before the word typed, so a Backspace at its start still sends the input event a phone's keyboard needs. */
const SENTINEL = ' ';

/** Keys that would move the input's own caret away from the end, where typing must land. */
const CARET_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown']);

/** The typing input's handlers. */
interface UseTestInputResult {
  onInput: (event: React.FormEvent<HTMLInputElement>) => void;
  onKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => void;
  onBlur: () => void;
  onSelect: (event: React.SyntheticEvent<HTMLInputElement>) => void;
  onPaste: (event: React.ClipboardEvent<HTMLInputElement>) => void;
  onCompositionStart: () => void;
  onCompositionEnd: (event: React.CompositionEvent<HTMLInputElement>) => void;
}

/**
 * Reads the typing input by comparing its value with the word being typed, so every keyboard types the same way.
 * @param test - The test it types into
 * @returns The input's handlers, with which Tab restarts with Quick restart on, blurring pauses a running test, a
 *   character key resumes a paused one untyped, Enter starts the next after one left alone, and a paste types nothing
 */
export function useTestInput(test: TypingTest): UseTestInputResult {
  const quickRestart = usePlayer((state) => state.settings.quickRestart);
  // The test a composition in progress started in, whose value is left to the input method until it ends.
  const composing = useRef<number | null>(null);
  const { inputRef, phaseRef, run, type, back, touch, pause, resume, restart } = test;
  const attempt = (): string => run.engine.session.typed.at(-1) ?? '';

  const sync = (): void => {
    const input = inputRef.current;
    if (!input || composing.current === run.id) return;
    // A new test, like one Restart starts mid word, writes its value over a composition from the test before, which
    // ends it, so none of its letters type into the new test.
    composing.current = null;
    const expected = SENTINEL + attempt();
    if (input.value !== expected) input.value = expected;
    caretToEnd(input);
  };

  // After every redraw, as a new test, a word stepped back into, or an ignored key leaves the value behind.
  useLayoutEffect(sync);

  const handleInput = (event: React.FormEvent<HTMLInputElement>): void => {
    const { value } = event.currentTarget;
    const word = attempt();
    const whole = event.nativeEvent instanceof InputEvent && event.nativeEvent.inputType === 'deleteWordBackward';
    if (!value.startsWith(SENTINEL)) {
      // The sentinel went too: everything in the word, then a step back into the word before.
      back(whole || word.length > 0);
      if (word.length > 0) back(false);
    } else {
      const next = value.slice(SENTINEL.length);
      let same = 0;
      while (same < next.length && same < word.length && next[same] === word[same]) same++;
      // A word delete takes the whole word, even where the browser's own delete stops at punctuation, like a comma.
      if (whole && word.length > 0) back(true);
      else for (let count = word.length - same; count > 0; count--) back(false);
      if (next.length > same) type(next.slice(same));
    }
    sync();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>): void => {
    // A key mid composition, like a Tab or Enter that picks or commits its text, belongs to the input method, so here it
    // only holds off the idle limit, and the page's key handlers leave it alone too.
    if (event.nativeEvent.isComposing) {
      touch();
      return;
    }
    if (event.key === 'Tab' && !event.shiftKey && quickRestart === 'tab') {
      event.preventDefault();
      restart();
      return;
    }
    // Tab out of a running test pauses it before focus moves, so focus goes on to what the pause shows, like Start over,
    // rather than to the quiet onboarding it hides.
    if (event.key === 'Tab') {
      pause();
      return;
    }
    // Focus alone never resumes a paused test, as when the window comes back or Tab lands here, but a character key does.
    if (phaseRef.current === 'paused' && event.key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey) {
      event.preventDefault();
      resume();
      return;
    }
    // A test left alone takes no keys, but Enter starts the next one here too, as it does from the page.
    if (event.key === 'Enter' && phaseRef.current === 'abandoned') {
      event.preventDefault();
      restart();
      return;
    }
    if (CARET_KEYS.has(event.key) || event.key === 'Enter') event.preventDefault();
    touch();
  };

  return {
    onInput: handleInput,
    onKeyDown: handleKeyDown,
    onBlur: pause,
    onSelect: (event) => caretToEnd(event.currentTarget),
    onPaste: (event) => event.preventDefault(),
    onCompositionStart: () => {
      composing.current = run.id;
    },
    onCompositionEnd: (event) => {
      composing.current = null;
      handleInput(event);
    },
  };
}
