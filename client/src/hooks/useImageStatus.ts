import { useEffect, useState } from 'react';

import { API_TIMEOUT_MS } from '../constants/config';

export type ImageStatus = 'loading' | 'loaded' | 'failed';

const LOADED = new Set<string>();

export async function loadImage(src: string, { attempt = 0, asMask = false, signal = AbortSignal.timeout(API_TIMEOUT_MS) } = {}): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const image = new Image();
    const fail = (): void => reject(new Error(`Couldn't load ${src}`));
    if (asMask) image.crossOrigin = 'anonymous';
    image.onload = () => resolve();
    image.onerror = fail;
    signal.addEventListener('abort', fail);
    image.src = attempt > 0 ? `${src}&try=${attempt}` : src;
  });
  LOADED.add(src);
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
        .map((src) => loadImage(src, { attempt })),
    )
      .then(() => settle('loaded'))
      .catch(() => settle('failed'));
    return () => {
      cancelled = true;
    };
  }, [sources, attempt, key]);

  return { status: settled?.key === key ? settled.status : known ? 'loaded' : 'loading', retry: () => setAttempt((count) => count + 1) };
}
