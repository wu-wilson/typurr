import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { useElementWidth } from './useElementWidth';

import type { RefObject } from 'react';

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

  useLayoutEffect(() => {
    const flow = flowRef.current;
    if (!flow) return;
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
    const starts = words.slice(0, index - first + 1).filter((word, at, all) => at === 0 || word.offsetTop - all[at - 1].offsetTop >= line - 1);
    dropped.current.push(...starts.slice(0, -2).map((word) => Number(word.dataset.word)));
    setFirst(Number(starts[starts.length - 2].dataset.word));
  }, [flowRef, index, typedLength, first, wrap]);

  return first;
}
