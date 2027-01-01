import React from 'react';
import { useStore } from 'zustand';

import { useTestInput } from '../../hooks/useTestInput';

import type { TypingTest } from '../../hooks/useTypingTest';

const READ_AHEAD = 12;

interface TypingInputProps {
  test: TypingTest;
  keyboardUp: boolean;
  onFocused: (focused: boolean) => void;
}

export const TypingInput: React.FC<TypingInputProps> = ({ test, keyboardUp, onFocused }) => {
  const handlers = useTestInput(test);
  useStore(test.keystrokes);
  const { session } = test.run.engine;
  const index = session.typed.length - 1;

  return (
    <>
      <input
        ref={test.inputRef}
        type="text"
        aria-label="Type the words"
        aria-describedby="typing-words"
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        className="pointer-events-none absolute -mt-6 h-12 w-px text-[36px] opacity-0"
        data-keyboard-up={keyboardUp || undefined}
        {...handlers}
        onFocus={() => onFocused(true)}
        onBlur={() => {
          handlers.onBlur();
          window.setTimeout(() => onFocused(document.hasFocus() && document.activeElement === test.inputRef.current));
        }}
      />
      <span id="typing-words" translate="no" className="sr-only">
        {session.words.slice(index, index + READ_AHEAD).join(' ')}
      </span>
    </>
  );
};
