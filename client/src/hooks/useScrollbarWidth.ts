import { useLayoutEffect } from 'react';

/**
 * Measures the window's width with a classic scrollbar's in it, as `100vw` counts it for `.bleed`.
 * @returns The width in CSS pixels, which no pinch or zoom out changes, where `innerWidth` grows while a phone zooms out to
 *   fit something too wide, as it can for a moment as it turns upright
 */
function windowWidth(): number {
  const probe = document.createElement('div');
  probe.style.width = '100vw';
  document.body.append(probe);
  const { width } = probe.getBoundingClientRect();
  probe.remove();
  return width;
}

/** Keeps `--scrollbar` on `:root` at a classic scrollbar's width, for `index.css`. Call once, from the app shell. */
export function useScrollbarWidth(): void {
  useLayoutEffect(() => {
    const root = document.documentElement;
    // What's in the root narrows as a scrollbar comes and widens as it goes, and a page held still under an overlay keeps
    // the room as padding.
    const observer = new ResizeObserver(([{ contentRect }]) => {
      root.style.setProperty('--scrollbar', `${windowWidth() - contentRect.width}px`);
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);
}
