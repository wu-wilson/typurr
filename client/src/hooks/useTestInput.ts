import { useEffect, useLayoutEffect, useRef } from 'react';

import { usePlayer } from '../store/player';

import { caretToEnd, isCharacterKey, isInputMethodKey } from '../lib/focus';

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
 *   character key or any other text resumes a paused one untyped, Enter starts the next after one left alone, and a
 *   paste types nothing
 */
export function useTestInput(test: TypingTest): UseTestInputResult {
  const quickRestart = usePlayer((state) => state.settings.quickRestart);
  // The test a composition in progress started in, whose value is left to the input method until it ends.
  const composing = useRef<number | null>(null);
  // What the change on its way does, as an input type.
  const change = useRef('');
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

  // Read before the change lands, since once it has, Chrome calls a plain Backspace straight after a word delete a word
  // delete too, and it would clear the word it steps back into.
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
    // Text can also land with no `beforeinput`, as from an extension that dictates, and that deletes nothing.
    change.current = '';
    // Safari takes a composition out and puts it back as it lands, which would count its keys twice. The composition's end
    // reads what's left.
    if (inputType === 'deleteCompositionText' && composing.current !== null) return;
    const whole = inputType === 'deleteWordBackward';
    if (phaseRef.current === 'paused') {
      // Text from an input method, a phone's keyboard or AltGr, whose keys may not say what they type, resumes it as a
      // character key does. A composition that ends as focus goes doesn't.
      if (value.length > SENTINEL.length + word.length && document.hasFocus() && document.activeElement === input) resume();
    } else if (whole || !value.startsWith(SENTINEL)) {
      // A word delete takes the whole word, even where the browser's own stops at punctuation, like a comma. A delete that
      // took the sentinel too clears the word, as Cmd and Backspace does, and only from an empty one steps back into the
      // word before.
      back(whole || word.length > 0);
    } else {
      let next = value.slice(SENTINEL.length);
      // An input method can put spaces in what it's composing, like Pinyin's between syllables, so until that lands only
      // the letters before the first one type.
      if (composing.current !== null) [next] = next.split(/\p{Zs}/u);
      let same = 0;
      while (same < next.length && same < word.length && next[same] === word[same]) same++;
      for (let count = word.length - same; count > 0; count--) back(false);
      if (next.length > same) type(next.slice(same));
    }
    sync();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>): void => {
    // One an input method takes, like the Tab or Enter that picks its text, only counts as a key here, and the page's key
    // handlers leave it alone too.
    if (isInputMethodKey(event.nativeEvent)) {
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
    if (phaseRef.current === 'paused' && isCharacterKey(event)) {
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
    // With Alt they're the browser's, as Alt and Left goes back on Windows, and a caret they move comes back to the end.
    if ((CARET_KEYS.has(event.key) && !event.altKey) || event.key === 'Enter') event.preventDefault();
    touch();
  };

  return {
    onInput: handleInput,
    onKeyDown: handleKeyDown,
    onBlur: pause,
    onSelect: (event) => caretToEnd(event.currentTarget),
    onPaste: (event) => event.preventDefault(),
    onCompositionStart: () => {
      // A paused test takes no text, so none stays in the input to type once it resumes.
      if (phaseRef.current !== 'paused') composing.current = run.id;
    },
    onCompositionEnd: (event) => {
      composing.current = null;
      handleInput(event);
    },
  };
}
