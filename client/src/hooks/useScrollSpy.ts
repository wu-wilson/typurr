import { useCallback, useEffect, useRef, useState } from 'react';

const READING_BAND = '-72px 0px -60% 0px';

const MOVING_ON_EVENTS = ['wheel', 'keydown', 'pointerdown'] as const;

const PAGE_RESTED_MS = 200;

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
    const markSection = (): void => {
      if (picked.current) return;
      const atTop = window.scrollY <= 0;
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const id = atTop ? ids[0] : atEnd ? ids[ids.length - 1] : ids.find((section) => reading.has(section));
      if (id) setCurrent(id);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) reading.add(entry.target.id);
          else reading.delete(entry.target.id);
        }
        markSection();
      },
      { rootMargin: READING_BAND },
    );
    for (const id of ids) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    const letGoOfPick = (): void => {
      picked.current = false;
    };
    const handleScroll = (): void => {
      const now = performance.now();
      const startsNewScroll = now - lastScroll.current > PAGE_RESTED_MS;
      if (startsNewScroll) picked.current = false;
      lastScroll.current = now;
      markSection();
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    for (const type of MOVING_ON_EVENTS) window.addEventListener(type, letGoOfPick, { capture: true, passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', handleScroll);
      for (const type of MOVING_ON_EVENTS) window.removeEventListener(type, letGoOfPick, { capture: true });
    };
  }, [ids]);

  const pick = useCallback((id: string) => {
    picked.current = true;
    lastScroll.current = performance.now();
    setCurrent(id);
  }, []);

  return { current, pick };
}
