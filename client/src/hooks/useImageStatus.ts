import { useCallback, useEffect, useState } from 'react';

import { API_TIMEOUT_MS } from '../constants/config';

export type ImageStatus = 'loading' | 'loaded' | 'failed';

const LOADED = new Set<string>();

export function loadImage(src: string, attempt = 0): Promise<void> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const settle = (loaded: boolean): void => {
      window.clearTimeout(timer);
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

interface UseImageStatusResult {
  status: ImageStatus;
  retry: () => void;
}

export function useImageStatus(sources: string): UseImageStatusResult {
  const [attempt, setAttempt] = useState(0);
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
