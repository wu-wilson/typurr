import { useEffect, useLayoutEffect } from 'react';

import { useReducedMotion } from './useMotion';

import type { RefObject } from 'react';

/** The caret's blink: on for half a second, off for half, with no fade. */
const BLINK: KeyframeAnimationOptions = { duration: 1000, iterations: Infinity, easing: 'steps(2, jump-none)' };

/**
 * Puts the caret before the next letter to type, or after the last letter typed, and blinks it.
 * @param flowRef - The element the words wrap in, which the caret is placed in
 * @param caretRef - The caret
 * @param index - The word the caret is in
 * @param typedLength - Letters typed in that word
 * @param blink - Whether it should blink now, as while the test waits for its first key, unless motion is reduced
 */
export function useCaret(flowRef: RefObject<HTMLElement | null>, caretRef: RefObject<HTMLElement | null>, index: number, typedLength: number, blink: boolean): void {
  const reduced = useReducedMotion();

  // In the keystroke's own frame, so it never trails, and after every render, since a wrapped line, a dropped line or
  // the font loading can move it as much as a key can.
  useLayoutEffect(() => {
    const caret = caretRef.current;
    const word = flowRef.current?.querySelector<HTMLElement>(`[data-word="${index}"]`);
    if (!caret || !word) return;
    const letters = Array.from(word.children).filter((letter): letter is HTMLElement => letter instanceof HTMLElement);
    const letter = letters[Math.min(typedLength, letters.length - 1)];
    if (!letter) return;
    const x = typedLength < letters.length ? letter.offsetLeft : letter.offsetLeft + letter.offsetWidth;
    caret.style.transform = `translate(${x}px, ${word.offsetTop}px)`;
  });

  useEffect(() => {
    const caret = caretRef.current;
    if (!caret || !blink || reduced) return;
    const animation = caret.animate([{ opacity: 1 }, { opacity: 0 }], BLINK);
    return () => animation.cancel();
  }, [caretRef, blink, reduced]);
}
