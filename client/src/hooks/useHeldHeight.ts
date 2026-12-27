import { useEffect, useState } from 'react';

import type { RefObject } from 'react';

export function useHeldHeight(ref: RefObject<HTMLElement | null>, key: number): number {
  const [held, setHeld] = useState({ key, height: 0 });

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      const { height } = element.getBoundingClientRect();
      setHeld((shown) => {
        const tallest = shown.key === key ? shown.height : 0;
        return height > tallest ? { key, height } : shown;
      });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, key]);

  return held.key === key ? held.height : 0;
}
