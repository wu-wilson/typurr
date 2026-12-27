import { useCallback, useEffect, useRef, useState } from 'react';

const READING_BAND = '-72px 0px -60% 0px';

const MOVES_ON = ['wheel', 'keydown', 'pointerdown'] as const;

const REST_MS = 200;

interface UseScrollSpyResult {
  current: string;
  pick: (id: string) => void;
}

export function useScrollSpy(ids: readonly string[]): UseScrollSpyResult {
  const [current, setCurrent] = useState(ids[0]);
  const picked = useRef(false);
  const lastScroll = useRef(0);

  useEffect(() => {
    const reading = new Set<string>();
    const mark = (): void => {
      if (picked.current) return;
      const end = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const id = window.scrollY <= 0 ? ids[0] : end ? ids[ids.length - 1] : ids.find((section) => reading.has(section));
      if (id) setCurrent(id);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) reading.add(entry.target.id);
          else reading.delete(entry.target.id);
        }
        mark();
      },
      { rootMargin: READING_BAND },
    );
    for (const id of ids) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    const handleMove = (): void => {
      picked.current = false;
    };
    const handleScroll = (): void => {
      const now = performance.now();
      if (now - lastScroll.current > REST_MS) picked.current = false;
      lastScroll.current = now;
      mark();
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    for (const type of MOVES_ON) window.addEventListener(type, handleMove, { capture: true, passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', handleScroll);
      for (const type of MOVES_ON) window.removeEventListener(type, handleMove, { capture: true });
    };
  }, [ids]);

  const pick = useCallback((id: string) => {
    picked.current = true;
    lastScroll.current = performance.now();
    setCurrent(id);
  }, []);

  return { current, pick };
}
