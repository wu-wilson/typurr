import { useEffect, useState } from 'react';

import { usePlayer } from '../store/player';

import { toUserMessage } from '../lib/api';

interface Reading<T> {
  path: string | null;
  answer: T | null;
  loading: boolean;
  error: string | null;
}

interface UseAccountReadResult<T> extends Omit<Reading<T>, 'path'> {
  retry: () => void;
}

function readingOf<T>(path: string | null, last?: Reading<T>): Reading<T> {
  return last?.path === path ? last : { path, answer: null, loading: path !== null, error: null };
}

export function useAccountRead<T>(
  path: string | null,
  follows: readonly unknown[],
  errorLine: string,
  onSettled?: (answer: T | null) => void,
): UseAccountReadResult<T> {
  const [last, setLast] = useState(() => readingOf<T>(path));
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (path === null) return;
    const { readAccount } = usePlayer.getState();
    let cancelled = false;
    const settle = (answer: T | null, error: string | null): void => {
      if (cancelled) return;
      onSettled?.(answer);
      setLast({ path, answer, loading: false, error });
    };
    setLast((current) => ({ ...readingOf(path, current), loading: true, error: null }));
    readAccount<T>(path)
      .then((answer) => settle(answer, null))
      .catch((err: unknown) => settle(null, toUserMessage(err, errorLine)));
    return () => {
      cancelled = true;
    };
  }, [path, ...follows, attempt]);

  const { answer, loading, error } = readingOf(path, last);
  return { answer, loading, error, retry: () => setAttempt((count) => count + 1) };
}
