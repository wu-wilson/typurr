import React, { Fragment, useRef } from 'react';

import { Word } from './Word';

import { useCaret } from '../../hooks/useCaret';
import { useWordLines } from '../../hooks/useWordLines';

import type { Session } from './session';
import type { Settings } from '../../types/settings';

const WORDS_DRAWN = 72;

function caretShape(caret: Settings['caret']): { className: string; style: React.CSSProperties } {
  if (caret === 'block') {
    return { className: 'forced-color-adjust-none bg-[color-mix(in_srgb,var(--acc)_30%,transparent)]', style: { width: '1ch', height: '1.2em', marginTop: 'calc((1lh - 1.2em) / 2)' } };
  }
  if (caret === 'under') {
    return { className: 'bg-acc', style: { width: '1ch', height: 2, marginTop: 'calc((1lh - 1em) / 2 + 0.95em)' } };
  }
  return { className: 'rounded-px bg-acc', style: { width: 2, height: '1.1em', marginLeft: -1, marginTop: 'calc((1lh - 1.1em) / 2)' } };
}

interface WordsProps {
  session: Session;
  inputRef: React.RefObject<HTMLInputElement | null>;
  fontSize: number;
  lineHeight: number;
  lines: number;
  caret: Settings['caret'];
  blink: boolean;
}

export const Words: React.FC<WordsProps> = ({ session, inputRef, fontSize, lineHeight, lines, caret, blink }) => {
  const flowRef = useRef<HTMLDivElement>(null);
  const caretRef = useRef<HTMLSpanElement>(null);
  const index = session.typed.length - 1;
  const typedLength = session.typed[index].length;
  const first = useWordLines(flowRef, index, typedLength, fontSize);
  const throughCaret = index + 1;
  const shape = caretShape(caret);
  useCaret(flowRef, caretRef, inputRef, index, typedLength, blink);

  return (
    <div
      aria-hidden="true"
      translate="no"
      className="overflow-y-clip font-mono text-untyped [font-variant-ligatures:none]"
      style={{ fontSize, lineHeight, height: `${lines}lh` }}
    >
      <div ref={flowRef} className="relative">
        {session.words.slice(first, Math.max(first + WORDS_DRAWN, throughCaret)).map((word, offset) => {
          const at = first + offset;
          return (
            <Fragment key={at}>
              <Word index={at} word={word} attempt={session.typed[at] ?? ''} past={at < index} />{' '}
            </Fragment>
          );
        })}
        <span ref={caretRef} className={`pointer-events-none absolute left-0 top-0 block ${shape.className}`} style={shape.style} />
      </div>
    </div>
  );
};
