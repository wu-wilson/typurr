import { useCallback, useEffect, useRef, useState } from 'react';

/** Where a section counts as the one being read: from 72px down, where scroll padding stops one under the header. */
const READING_BAND = '-72px 0px -60% 0px';

/** What the player does to move on from a picked section: a wheel, a key, or a press of the mouse or a finger. */
const MOVES_ON = ['wheel', 'keydown', 'pointerdown'] as const;

/** How long (ms) the page rests before its next scroll counts as moving on from a picked section. */
const REST_MS = 200;

/** Result of {@link useScrollSpy}. */
interface UseScrollSpyResult {
  /** The id of the section being read, or of the one picked from the list. */
  current: string;
  /** Marks a section picked from the list, while the page scrolls to it and until the player moves on. */
  pick: (id: string) => void;
}

/**
 * Which of a page's sections is being read, for a side list that marks it.
 * @param ids - The sections' element ids, in page order
 * @returns The section in the reading band, the first until one scrolls into it and the last at the page's end, and the
 *   way to pick one
 */
export function useScrollSpy(ids: readonly string[]): UseScrollSpyResult {
  const [current, setCurrent] = useState(ids[0]);
  // A section picked from the list stays marked until the player moves on, since a page too short to bring it to the
  // band stops with another section there.
  const picked = useRef(false);
  // When the page last scrolled, or a section was picked, so the scroll a pick starts runs on as part of the pick.
  const lastScroll = useRef(0);

  useEffect(() => {
    const reading = new Set<string>();
    // A short window's first section sits below the band at the page's top, and the last section may never reach it, so
    // the top marks the first and the end of a page that scrolls marks the last.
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
    // A scroll after the page has rested moves on too, as a screen reader's cursor does with no key the page hears.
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
