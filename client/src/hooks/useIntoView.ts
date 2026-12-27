import { useEffect, useRef } from 'react';

import type { RefObject } from 'react';

const UNSCROLLED_PX = 24;

export function useIntoView<T extends HTMLElement = HTMLDivElement>(showing: string | boolean | null): RefObject<T | null> {
  const ref = useRef<T>(null);
  const lastShowing = useRef(showing);
  const scrollAtPress = useRef(window.scrollY);

  useEffect(() => {
    const handleClick = (event: MouseEvent): void => {
      const beside = ref.current?.parentElement;
      if (!beside || (event.target instanceof Node && beside.contains(event.target))) scrollAtPress.current = window.scrollY;
    };
    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, []);

  useEffect(() => {
    const unscrolledSincePress = Math.abs(window.scrollY - scrollAtPress.current) < UNSCROLLED_PX;
    if (showing && showing !== lastShowing.current && unscrolledSincePress) {
      ref.current?.scrollIntoView({ block: 'nearest' });
      scrollAtPress.current = window.scrollY;
    }
    lastShowing.current = showing;
  }, [showing]);

  return ref;
}
