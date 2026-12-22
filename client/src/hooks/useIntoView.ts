import { useEffect, useRef } from 'react';

import type { RefObject } from 'react';

/** How far (px) the page may shift after a press and still count as unscrolled, as when text above the press rewraps. */
const SHIFT = 24;

/**
 * Brings a line or a tip a press raises into view, since it can land past a short window's end or under a phone's tab bar.
 * @param showing - What shows, or null or false for nothing. Each new one comes into view, apart from one there from the
 *   start, since a page opens at its top, and one that comes once the player has scrolled on
 * @returns The ref for the element to bring into view, which shares its parent with what raises it
 */
export function useIntoView<T extends HTMLElement = HTMLDivElement>(showing: string | boolean | null): RefObject<T | null> {
  const ref = useRef<T>(null);
  const last = useRef(showing);
  // Where the page stood at the last press beside the line. A line can come seconds after its press, and by then the
  // player may be reading somewhere else.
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
