import React, { memo } from 'react';

type LetterState = 'ok' | 'wrong' | 'extra' | 'missed' | 'ahead';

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
  attempt: string;
  past: boolean;
}

const WordView: React.FC<WordProps> = ({ index, word, attempt, past }) => {
  const length = Math.max(word.length, attempt.length);

  return (
    <span data-word={index} className="inline-block whitespace-nowrap">
      {Array.from({ length }, (_, at) => {
        const expected = word[at];
        const got = attempt[at];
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

export const Word = memo(WordView);
