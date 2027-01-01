import { useEffect, useState } from 'react';

import { hasLoaded, loadImage } from '../lib/image';

export type ImageStatus = 'loading' | 'loaded' | 'failed';

interface UseImageStatusResult {
  status: ImageStatus;
  retry: () => void;
}

export function useImageStatus(sources: string): UseImageStatusResult {
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState<{ key: string; status: ImageStatus } | null>(null);
  const key = `${attempt} ${sources}`;
  const known = sources.split(' ').every((src) => !src || hasLoaded(src));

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
