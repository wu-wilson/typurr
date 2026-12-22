import { useLayoutEffect } from 'react';

/** Keeps `--scrollbar` on `:root` at a classic scrollbar's width, for `index.css`. Call once, from the app shell. */
export function useScrollbarWidth(): void {
  useLayoutEffect(() => {
    const root = document.documentElement;
    // What's in the root narrows as a scrollbar comes and widens as it goes, and a page held still under an overlay keeps
    // the room as padding. A pinch zoom narrows the window but not the root, so the width never drops below 0.
    const observer = new ResizeObserver(([{ contentRect }]) => {
      root.style.setProperty('--scrollbar', `${Math.max(0, window.innerWidth - contentRect.width)}px`);
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);
}
