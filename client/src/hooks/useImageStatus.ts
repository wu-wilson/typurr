import { useCallback, useEffect, useState } from 'react';

import { API_TIMEOUT_MS } from '../constants/config';

/** Where a set of pictures stands: still on its way, all in, or at least one that failed. */
export type ImageStatus = 'loading' | 'loaded' | 'failed';

/** Pictures that have loaded this visit, so asking for them again reads as loaded from the first render. */
const LOADED = new Set<string>();

/**
 * Loads a picture and notes it once it's in.
 * @param src - The picture's URL, from `art()`, so it has a query already
 * @param attempt - Which try this is. Past the first, the URL changes so the browser asks the server again
 * @returns Resolves once it's in, and rejects when it fails or outlasts `API_TIMEOUT_MS`
 */
export function loadImage(src: string, attempt = 0): Promise<void> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const settle = (loaded: boolean): void => {
      window.clearTimeout(timer);
      // A picture that answers once this load has given up changes nothing, and Try again asks for it afresh.
      image.onload = null;
      image.onerror = null;
      if (!loaded) {
        reject(new Error(`Couldn't load ${src}`));
        return;
      }
      LOADED.add(src);
      resolve();
    };
    const timer = window.setTimeout(() => settle(false), API_TIMEOUT_MS);
    image.onload = () => settle(true);
    image.onerror = () => settle(false);
    image.src = attempt > 0 ? `${src}&try=${attempt}` : src;
  });
}

/** Result of {@link useImageStatus}. */
interface UseImageStatusResult {
  status: ImageStatus;
  /** Asks for the pictures again, after one failed. */
  retry: () => void;
}

/**
 * Follows whether some art has loaded, so what shows it can hold its place until it's in or say that it failed.
 * @param sources - The art's URLs, joined by spaces so the list is stable between renders
 * @returns Whether every picture loaded, and a way to try again
 */
export function useImageStatus(sources: string): UseImageStatusResult {
  const [attempt, setAttempt] = useState(0);
  // Kept with the pictures and the attempt it answers, so pictures not seen yet read as loading from their first render.
  const [settled, setSettled] = useState<{ key: string; status: ImageStatus } | null>(null);
  const key = `${attempt} ${sources}`;
  const known = sources.split(' ').every((src) => !src || LOADED.has(src));

  useEffect(() => {
    let cancelled = false;
    const settle = (status: ImageStatus): void => {
      if (!cancelled) setSettled({ key, status });
    };
    Promise.all(
      sources
        .split(' ')
        .filter(Boolean)
        .map((src) => loadImage(src, attempt)),
    )
      .then(() => settle('loaded'))
      .catch(() => settle('failed'));
    return () => {
      cancelled = true;
    };
  }, [sources, attempt, key]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);
  return { status: settled?.key === key ? settled.status : known ? 'loaded' : 'loading', retry };
}
