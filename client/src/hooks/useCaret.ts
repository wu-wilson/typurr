import { useEffect, useLayoutEffect } from 'react';

import { useReducedMotion } from './useMotion';

import { middleOf } from '../lib/geometry';

import type { RefObject } from 'react';

const BLINK: KeyframeAnimationOptions = { duration: 1000, iterations: Infinity, easing: 'steps(2, jump-none)' };

export function useCaret(flowRef: RefObject<HTMLElement | null>, caretRef: RefObject<HTMLElement | null>, inputRef: RefObject<HTMLInputElement | null>, index: number, typedLength: number, blink: boolean): void {
  const reduced = useReducedMotion();

  const placeCaret = (): void => {
    const caret = caretRef.current;
    const word = flowRef.current?.querySelector<HTMLElement>(`[data-word="${index}"]`);
    if (!caret || !word) return;
    const nextLetter = word.children[typedLength];
    const wordEnd = word.offsetLeft + word.offsetWidth;
    const x = nextLetter instanceof HTMLElement ? nextLetter.offsetLeft : wordEnd;
    caret.style.transform = `translate(${x}px, ${word.offsetTop}px)`;
    const input = inputRef.current;
    const inputOrigin = input?.offsetParent?.getBoundingClientRect();
    const middle = middleOf(caret);
    if (!input || !inputOrigin || !middle) return;
    input.style.setProperty('--caret', `${middle.x - inputOrigin.left}px ${middle.y - inputOrigin.top}px`);
  };

  useLayoutEffect(placeCaret);

  useEffect(() => {
    const caret = caretRef.current;
    if (!caret || !blink || reduced) return;
    const animation = caret.animate([{ opacity: 1 }, { opacity: 0 }], BLINK);
    return () => animation.cancel();
  }, [caretRef, blink, reduced]);
}
