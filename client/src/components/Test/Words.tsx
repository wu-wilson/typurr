import React, { Fragment, useRef } from 'react';

import { Word } from './Word';

import { useCaret } from '../../hooks/useCaret';
import { useWordLines } from '../../hooks/useWordLines';

import type { Session } from './session';
import type { Settings } from '../../types/settings';

/** Words drawn from the first line on, plenty for three lines at the smallest text on the widest column. */
const DRAWN = 72;

/**
 * A caret's shape in the accent, sized in em so it follows the text size.
 * @param caret - Settings' caret
 * @param lineHeight - The words' line height, which centers the caret on its line
 * @returns Its classes and style, with its top margin from its line's top
 */
function caretShape(caret: Settings['caret'], lineHeight: number): { className: string; style: React.CSSProperties } {
  if (caret === 'block') {
    return { className: 'bg-[color-mix(in_srgb,var(--acc)_30%,transparent)]', style: { width: '1ch', height: '1.2em', marginTop: `${(lineHeight - 1.2) / 2}em` } };
  }
  if (caret === 'under') {
    return { className: 'bg-acc', style: { width: '1ch', height: 2, marginTop: `${(lineHeight - 1) / 2 + 0.95}em` } };
  }
  return { className: 'rounded-px bg-acc', style: { width: 2, height: '1.1em', marginLeft: -1, marginTop: `${(lineHeight - 1.1) / 2}em` } };
}

interface WordsProps {
  session: Session;
  /** The text size in px. */
  fontSize: number;
  lineHeight: number;
  /** How many lines show: three from desktop up, four on a phone. */
  lines: number;
  caret: Settings['caret'];
  /** Blinks the caret, as while the test waits for its first key. */
  blink: boolean;
}

/**
 * The test's words in lines, with the line being typed second once it's past the first, and the caret.
 * @param props - The session, the text size and line height, how many lines show, the caret's shape and whether it
 *   blinks
 * @returns The words
 */
export const Words: React.FC<WordsProps> = ({ session, fontSize, lineHeight, lines, caret, blink }) => {
  const flowRef = useRef<HTMLDivElement>(null);
  const caretRef = useRef<HTMLSpanElement>(null);
  const index = session.typed.length - 1;
  const typedLength = session.typed[index].length;
  const first = useWordLines(flowRef, index, typedLength, fontSize);
  const shape = caretShape(caret, lineHeight);
  useCaret(flowRef, caretRef, index, typedLength, blink);

  // Screen readers read the input's description instead. The words up to the caret's are always drawn, so lines that
  // wrap anew from the first word partway through a test, at a new width or text size, find the caret's line again.
  return (
    <div aria-hidden="true" className="overflow-hidden font-mono text-untyped" style={{ fontSize, lineHeight, height: `${lines * lineHeight}em` }}>
      <div ref={flowRef} className="relative">
        {session.words.slice(first, Math.max(first + DRAWN, index + 1)).map((word, offset) => {
          const at = first + offset;
          return (
            <Fragment key={at}>
              <Word index={at} word={word} attempt={at <= index ? session.typed[at] : null} past={at < index} />{' '}
            </Fragment>
          );
        })}
        <span ref={caretRef} className={`pointer-events-none absolute left-0 top-0 block ${shape.className}`} style={shape.style} />
      </div>
    </div>
  );
};
