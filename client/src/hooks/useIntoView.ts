import { useEffect, useRef } from 'react';

import type { RefObject } from 'react';

const SHIFT = 24;

export function useIntoView<T extends HTMLElement = HTMLDivElement>(showing: string | boolean | null): RefObject<T | null> {
  const ref = useRef<T>(null);
  const last = useRef(showing);
  const stoodAt = useRef(window.scrollY);

  useEffect(() => {
    const handleClick = (event: MouseEvent): void => {
      const beside = ref.current?.parentElement;
      if (!beside || (event.target instanceof Node && beside.contains(event.target))) stoodAt.current = window.scrollY;
    };
    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, []);

  useEffect(() => {
    if (showing && showing !== last.current && Math.abs(window.scrollY - stoodAt.current) < SHIFT) {
      ref.current?.scrollIntoView({ block: 'nearest' });
      stoodAt.current = window.scrollY;
    }
    last.current = showing;
  }, [showing]);

  return ref;
}
