import { useLayoutEffect, useState } from 'react';

import type { RefObject } from 'react';

/**
 * Tracks an element's content width as it resizes.
 * @param ref - The element to measure
 * @returns Its width in CSS pixels, or 0 before the first measure
 */
export function useElementWidth(ref: RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState(0);

  // Measured once before paint, so the first frame drawn already fits, like the cafe's extra furniture on a wide screen.
  // Unrounded, as the observer measures it, so its first report never redraws a frame that already fits.
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const { paddingLeft, paddingRight, borderLeftWidth, borderRightWidth } = getComputedStyle(element);
    const edges = [paddingLeft, paddingRight, borderLeftWidth, borderRightWidth].reduce((sum, edge) => sum + parseFloat(edge), 0);
    setWidth(element.getBoundingClientRect().width - edges);
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return width;
}
