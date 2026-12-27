import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { useElementWidth } from './useElementWidth';

import type { RefObject } from 'react';

export function useWordLines(flowRef: RefObject<HTMLElement | null>, index: number, typedLength: number, fontSize: number): number {
  const [first, setFirst] = useState(0);
  const [fontsReady, setFontsReady] = useState(false);
  const droppedLineStarts = useRef<number[]>([]);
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

  useLayoutEffect(() => {
    const flow = flowRef.current;
    if (!flow) return;
    if (wrap !== wrappedAt.current) {
      wrappedAt.current = wrap;
      if (first > 0) {
        droppedLineStarts.current = [];
        setFirst(0);
        return;
      }
    }
    if (index < first) {
      setFirst(droppedLineStarts.current.pop() ?? 0);
      return;
    }
    const words = Array.from(flow.querySelectorAll<HTMLElement>('[data-word]'));
    const current = words[index - first];
    if (!current) return;
    const lineHeight = current.offsetHeight;
    const onFirstTwoLines = current.offsetTop - words[0].offsetTop < lineHeight * 2 - 1;
    if (onFirstTwoLines) return;
    const lineStarts = words.slice(0, index - first + 1).filter((word, at, all) => at === 0 || word.offsetTop - all[at - 1].offsetTop >= lineHeight - 1);
    droppedLineStarts.current.push(...lineStarts.slice(0, -2).map((word) => Number(word.dataset.word)));
    setFirst(Number(lineStarts[lineStarts.length - 2].dataset.word));
  }, [flowRef, index, typedLength, first, wrap]);

  return first;
}
