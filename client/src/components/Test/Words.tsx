import React, { Fragment, useRef } from 'react';

import { Word } from './Word';

import { useCaret } from '../../hooks/useCaret';
import { useWordLines } from '../../hooks/useWordLines';

import type { Session } from './session';
import type { Settings } from '../../types/settings';

/** Words drawn from the first line on, plenty to fill the lines shown at every width and text size. */
const DRAWN = 72;

/**
 * A caret's shape in the accent, sized in em so it follows the text size.
 * @param caret - Settings' caret
 * @param lineHeight - The words' line height, which centers the caret on its line
 * @returns Its classes and style, with its top margin from its line's top
 */
function caretShape(caret: Settings['caret'], lineHeight: number): { className: string; style: React.CSSProperties } {
  if (caret === 'block') {
    // Forced colors would paint a mixed color out, so the block opts out.
    return { className: 'forced-color-adjust-none bg-[color-mix(in_srgb,var(--acc)_30%,transparent)]', style: { width: '1ch', height: '1.2em', marginTop: `${(lineHeight - 1.2) / 2}em` } };
  }
  if (caret === 'under') {
    return { className: 'bg-acc', style: { width: '1ch', height: 2, marginTop: `${(lineHeight - 1) / 2 + 0.95}em` } };
  }
  return { className: 'rounded-px bg-acc', style: { width: 2, height: '1.1em', marginLeft: -1, marginTop: `${(lineHeight - 1.1) / 2}em` } };
}

interface WordsProps {
  session: Session;
  /** The typing input, which goes along with the caret. */
  inputRef: React.RefObject<HTMLInputElement | null>;
  /** The text size in px. */
  fontSize: number;
  lineHeight: number;
  /** How many lines show. */
  lines: number;
  caret: Settings['caret'];
  /** Blinks the caret, as while the test waits for its first key. */
  blink: boolean;
}

/**
 * The test's words in lines, with the line being typed second once it's past the first, and the caret.
 * @param props - The session, the typing input, the text size and line height, how many lines show, the caret's shape
 *   and whether it blinks
 * @returns The words
 */
export const Words: React.FC<WordsProps> = ({ session, inputRef, fontSize, lineHeight, lines, caret, blink }) => {
  const flowRef = useRef<HTMLDivElement>(null);
  const caretRef = useRef<HTMLSpanElement>(null);
  const index = session.typed.length - 1;
  const typedLength = session.typed[index].length;
  const first = useWordLines(flowRef, index, typedLength, fontSize);
  const shape = caretShape(caret, lineHeight);
  useCaret(flowRef, caretRef, inputRef, index, typedLength, blink);

  // Screen readers read the input's description instead. The words up to the caret's are always drawn, so lines that
  // wrap anew from the first word partway through a test, at a new width or text size, find the caret's line again.
  // Only the lines past the last are cut off, since the caret reaches past a line's ends: half a bar before its first
  // letter, and a whole block after its last. Ligatures are off, or Chivo Mono draws the f and i of find as one letter.
  // A browser that translates the page leaves the words alone, since what's typed is compared with them as written.
  return (
    <div
      aria-hidden="true"
      translate="no"
      className="overflow-y-clip font-mono text-untyped [font-variant-ligatures:none]"
      style={{ fontSize, lineHeight, height: `${lines * lineHeight}em` }}
    >
      <div ref={flowRef} className="relative">
        {session.words.slice(first, Math.max(first + DRAWN, index + 1)).map((word, offset) => {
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
