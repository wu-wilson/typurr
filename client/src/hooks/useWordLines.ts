import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { useElementWidth } from './useElementWidth';

import type { RefObject } from 'react';

/**
 * Keeps the line being typed second once the caret is past the first, so the lines above the one before it drop out.
 * @param flowRef - The element the words wrap in, positioned so each word's `offsetTop` is measured from it
 * @param index - The word the caret is in
 * @param typedLength - Letters typed in that word, since extra letters can wrap it onto the next line
 * @param fontSize - The text size in px, since a new one wraps the lines anew, as a new width does
 * @returns The first word to draw, which steps back as the caret steps back into a dropped line
 */
export function useWordLines(flowRef: RefObject<HTMLElement | null>, index: number, typedLength: number, fontSize: number): number {
  const [first, setFirst] = useState(0);
  const [fontsReady, setFontsReady] = useState(false);
  const dropped = useRef<number[]>([]);
  const width = useElementWidth(flowRef);
  const wrap = `${width} ${fontSize} ${fontsReady}`;
  const wrappedAt = useRef(wrap);

  useEffect(() => {
    let cancelled = false;
    void document.fonts.ready.then(() => {
      if (!cancelled) setFontsReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Lines are measured after layout, so they follow the width, the text size and the font as it loads.
  useLayoutEffect(() => {
    const flow = flowRef.current;
    if (!flow) return;
    // Lines that wrap anew, wider or in smaller text, could bring the caret up to the first line shown, with the line
    // before it gone, so every dropped line comes back and the lines drop again.
    if (wrap !== wrappedAt.current) {
      wrappedAt.current = wrap;
      if (first > 0) {
        dropped.current = [];
        setFirst(0);
        return;
      }
    }
    if (index < first) {
      setFirst(dropped.current.pop() ?? 0);
      return;
    }
    const words = Array.from(flow.querySelectorAll<HTMLElement>('[data-word]'));
    const current = words[index - first];
    if (!current) return;
    const line = current.offsetHeight;
    if (current.offsetTop - words[0].offsetTop < line * 2 - 1) return;
    // The first word of each line up to the caret's. Every line above the one before the caret's drops at once.
    const starts = words.slice(0, index - first + 1).filter((word, at, all) => at === 0 || word.offsetTop - all[at - 1].offsetTop >= line - 1);
    dropped.current.push(...starts.slice(0, -2).map((word) => Number(word.dataset.word)));
    setFirst(Number(starts[starts.length - 2].dataset.word));
  }, [flowRef, index, typedLength, first, wrap]);

  return first;
}
