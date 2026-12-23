import { useEffect, useLayoutEffect } from 'react';

import { useReducedMotion } from './useMotion';

import { middleOf } from '../lib/geometry';

import type { RefObject } from 'react';

/** The caret's blink: on for half a second, off for half, with no fade. */
const BLINK: KeyframeAnimationOptions = { duration: 1000, iterations: Infinity, easing: 'steps(2, jump-none)' };

/**
 * Puts the caret before the next letter to type, or after the last letter typed, and blinks it.
 * @param flowRef - The element the words wrap in, which the caret is placed in
 * @param caretRef - The caret
 * @param inputRef - The typing input, which is told where the caret is in `--caret`, so it can go along with it
 * @param index - The word the caret is in
 * @param typedLength - Letters typed in that word
 * @param blink - Whether it should blink now, as while the test waits for its first key, unless motion is reduced
 */
export function useCaret(flowRef: RefObject<HTMLElement | null>, caretRef: RefObject<HTMLElement | null>, inputRef: RefObject<HTMLInputElement | null>, index: number, typedLength: number, blink: boolean): void {
  const reduced = useReducedMotion();

  // In the keystroke's own frame, so it never trails, and after every render, since a wrapped line, a dropped line or
  // the font loading can move it as much as a key can.
  useLayoutEffect(() => {
    const caret = caretRef.current;
    const word = flowRef.current?.querySelector<HTMLElement>(`[data-word="${index}"]`);
    if (!caret || !word) return;
    // The word's own end, since Safari rounds a letter's width up and would leave the caret nearly 2px past it.
    const next = word.children[typedLength];
    const x = next instanceof HTMLElement ? next.offsetLeft : word.offsetLeft + word.offsetWidth;
    caret.style.transform = `translate(${x}px, ${word.offsetTop}px)`;
    // The caret's middle, from the corner of what the input is placed in. One that's fixed to the window has none and
    // stays put.
    const input = inputRef.current;
    const corner = input?.offsetParent?.getBoundingClientRect();
    const middle = middleOf(caret);
    if (!input || !corner || !middle) return;
    input.style.setProperty('--caret', `${middle.x - corner.left}px ${middle.y - corner.top}px`);
  });

  useEffect(() => {
    const caret = caretRef.current;
    if (!caret || !blink || reduced) return;
    const animation = caret.animate([{ opacity: 1 }, { opacity: 0 }], BLINK);
    return () => animation.cancel();
  }, [caretRef, blink, reduced]);
}
