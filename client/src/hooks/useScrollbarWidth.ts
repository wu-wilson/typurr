import { useLayoutEffect } from 'react';

import { appInert } from '../lib/focus';

function measure100vw(): number {
  const probe = document.createElement('div');
  probe.style.width = '100vw';
  document.body.append(probe);
  const { width } = probe.getBoundingClientRect();
  probe.remove();
  return width;
}

export function useScrollbarWidth(): void {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const observer = new ResizeObserver(([{ contentRect }]) => {
      if (!appInert()) root.style.setProperty('--scrollbar', `${measure100vw() - contentRect.width}px`);
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);
}
