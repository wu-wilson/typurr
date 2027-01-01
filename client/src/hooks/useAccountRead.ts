import { useEffect, useState } from 'react';

import { readAccount } from '../store/player';

import { toUserMessage } from '../lib/api';

interface Reading {
  loading: boolean;
  error: string | null;
}

interface UseAccountReadResult extends Reading {
  retry: () => void;
}

export function useAccountRead<T>(
  path: string | null,
  follows: readonly unknown[],
  errorLine: string,
  onSettled: (answer: T | null) => void,
): UseAccountReadResult {
  const [reading, setReading] = useState<Reading>({ loading: true, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (path === null) return;
    let cancelled = false;
    const settle = (answer: T | null, error: string | null): void => {
      if (cancelled) return;
      onSettled(answer);
      setReading({ loading: false, error });
    };
    setReading({ loading: true, error: null });
    readAccount<T>(path)
      .then((answer) => settle(answer, null))
      .catch((err: unknown) => settle(null, toUserMessage(err, errorLine)));
    return () => {
      cancelled = true;
    };
  }, [path, ...follows, attempt]);

  return { loading: path !== null && reading.loading, error: reading.error, retry: () => setAttempt((count) => count + 1) };
}
