import { useLayoutEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { useTestOptions } from '../store/test';

import { LENGTHS } from '../constants/typing';

import type { TestKind } from '../types/test';

/**
 * Reads a test asked for in the route's state, as Stats' Try 100 words sends `{ test: kind }`, checking its shape.
 * @param state - The route's state, from anywhere
 * @returns The combination, or null when there's none or it isn't one of the 28
 */
function requestedKind(state: unknown): TestKind | null {
  const test: unknown = state && typeof state === 'object' ? Reflect.get(state, 'test') : null;
  if (!test || typeof test !== 'object') return null;
  const [mode, length, punctuation, numbers]: unknown[] = ['mode', 'length', 'punctuation', 'numbers'].map((key) => Reflect.get(test, key));
  if (mode !== 'time' && mode !== 'words') return null;
  if (typeof length !== 'number' || !LENGTHS[mode].includes(length)) return null;
  if (typeof punctuation !== 'boolean' || typeof numbers !== 'boolean') return null;
  return { mode, length, punctuation, numbers };
}

/** Starts the exact test another page asked for through the route's state. */
export function useRequestedTest(): void {
  const { pathname, state } = useLocation();
  const navigate = useNavigate();
  const pickLength = useTestOptions((options) => options.pickLength);
  const setPunctuation = useTestOptions((options) => options.setPunctuation);
  const setNumbers = useTestOptions((options) => options.setNumbers);

  // Before paint, so the page never opens on another test for a frame.
  useLayoutEffect(() => {
    const kind = requestedKind(state);
    if (!kind) return;
    pickLength(kind.mode, kind.length);
    setPunctuation(kind.punctuation);
    setNumbers(kind.numbers);
    // Cleared, so a reload or Back doesn't ask again.
    navigate(pathname, { replace: true, state: null });
  }, [state, pathname, navigate, pickLength, setPunctuation, setNumbers]);
}
