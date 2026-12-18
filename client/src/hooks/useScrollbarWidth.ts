import { useLayoutEffect } from 'react';

/** Keeps `--scrollbar` on `:root` at a classic scrollbar's width, for `.bleed`. Call once, from the app shell. */
export function useScrollbarWidth(): void {
  useLayoutEffect(() => {
    const root = document.documentElement;
    // The root narrows as a scrollbar comes and widens as it goes. A pinch zoom narrows the window but not the root, so
    // the width never drops below 0.
    const measure = (): void => root.style.setProperty('--scrollbar', `${Math.max(0, window.innerWidth - root.clientWidth)}px`);
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
  }, []);
}
