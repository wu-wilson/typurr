import React, { memo } from 'react';

/** How a letter reads: typed right, typed wrong, typed past the word's end, skipped, or not reached yet. */
type LetterState = 'ok' | 'wrong' | 'extra' | 'missed' | 'ahead';

/** Wrong, extra and skipped letters are underlined as well as colored, so they read without color. */
const UNDERLINE = 'underline decoration-2 underline-offset-[0.25em]';

const LETTER_CLASS: Record<LetterState, string> = {
  ok: 'text-ink',
  wrong: `text-err ${UNDERLINE}`,
  extra: `text-[color-mix(in_srgb,var(--err)_70%,transparent)] ${UNDERLINE}`,
  missed: `decoration-err ${UNDERLINE}`,
  ahead: '',
};

interface WordProps {
  index: number;
  word: string;
  /** What was typed for it, or null before the caret reaches it. */
  attempt: string | null;
  /** Whether the caret moved on past it. */
  past: boolean;
}

/**
 * One word, letter by letter, memoized so only a word whose typing changes redraws.
 * @param props - Its place in the test, the word, what was typed for it and whether the caret moved past it
 * @returns The word, with wrong and extra letters showing what was typed
 */
const WordView: React.FC<WordProps> = ({ index, word, attempt, past }) => {
  const typed = attempt ?? '';
  const length = Math.max(word.length, typed.length);

  return (
    <span data-word={index} className="inline-block whitespace-nowrap">
      {Array.from({ length }, (_, at) => {
        const expected = word[at];
        const got = typed[at];
        let state: LetterState = got === expected ? 'ok' : 'wrong';
        if (got === undefined) state = past ? 'missed' : 'ahead';
        else if (expected === undefined) state = 'extra';
        return (
          <span key={at} className={LETTER_CLASS[state]}>
            {state === 'wrong' || state === 'extra' ? got : expected}
          </span>
        );
      })}
    </span>
  );
};

/**
 * One word of the test, redrawn only when what was typed for it changes.
 * @param props - Its place in the test, the word, what was typed for it and whether the caret moved past it
 * @returns The word
 */
export const Word = memo(WordView);
