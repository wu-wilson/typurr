import { useEffect, useState } from 'react';

import type { RefObject } from 'react';

/**
 * The tallest an element has been since a key last changed, so a box can keep that height when what's in it goes.
 * @param ref - The element to measure, inside the box that holds its height, like the message above the words
 * @param key - Starts a fresh hold when it changes, like each new test
 * @returns The height to hold in px, or 0 before the first measure
 */
export function useHeldHeight(ref: RefObject<HTMLElement | null>, key: number): number {
  const [held, setHeld] = useState({ key, height: 0 });

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      const { height } = element.getBoundingClientRect();
      // Set only when it's taller, so a new test with no message, or a message that goes, redraws nothing.
      setHeld((shown) => (height > (shown.key === key ? shown.height : 0) ? { key, height } : shown));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, key]);

  return held.key === key ? held.height : 0;
}
