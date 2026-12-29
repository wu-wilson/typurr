import { useEffect, useLayoutEffect } from 'react';

import { useReducedMotion } from './useMotion';

import { middleOf } from '../lib/geometry';

import type { RefObject } from 'react';

const BLINK: KeyframeAnimationOptions = { duration: 1000, iterations: Infinity, easing: 'steps(2, jump-none)' };

export function useCaret(flowRef: RefObject<HTMLElement | null>, caretRef: RefObject<HTMLElement | null>, inputRef: RefObject<HTMLInputElement | null>, index: number, typedLength: number, blink: boolean): void {
  const reduced = useReducedMotion();

  useLayoutEffect(() => {
    const caret = caretRef.current;
    const word = flowRef.current?.querySelector<HTMLElement>(`[data-word="${index}"]`);
    if (!caret || !word) return;
    const next = word.children[typedLength];
    const x = next instanceof HTMLElement ? next.offsetLeft : word.offsetLeft + word.offsetWidth;
    caret.style.transform = `translate(${x}px, ${word.offsetTop}px)`;
    const input = inputRef.current;
    const corner = input?.offsetParent?.getBoundingClientRect();
    const middle = middleOf(caret);
    if (!input || !corner || !middle) return;
    input.style.left = `min(${middle.x - corner.left}px, 100%)`;
    input.style.top = `${middle.y - corner.top}px`;
  });

  useEffect(() => {
    const caret = caretRef.current;
    if (!caret || !blink || reduced) return;
    const animation = caret.animate([{ opacity: 1 }, { opacity: 0 }], BLINK);
    return () => animation.cancel();
  }, [caretRef, blink, reduced]);
}
