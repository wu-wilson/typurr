import { useLayoutEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { useTestOptions } from '../store/test';

import { LENGTHS } from '../constants/typing';

import type { TestKind } from '../types/test';

function requestedKind(state: unknown): TestKind | null {
  const test: unknown = state && typeof state === 'object' ? Reflect.get(state, 'test') : null;
  if (!test || typeof test !== 'object') return null;
  const [mode, length, punctuation, numbers]: unknown[] = ['mode', 'length', 'punctuation', 'numbers'].map((key) => Reflect.get(test, key));
  if (mode !== 'time' && mode !== 'words') return null;
  if (typeof length !== 'number' || !LENGTHS[mode].some((allowed) => allowed === length)) return null;
  if (typeof punctuation !== 'boolean' || typeof numbers !== 'boolean') return null;
  return { mode, length, punctuation, numbers };
}

function requestedLetters(state: unknown): string[] | null {
  const letters: unknown = state && typeof state === 'object' ? Reflect.get(state, 'practiceLetters') : null;
  if (!Array.isArray(letters) || letters.length === 0) return null;
  return letters.every((letter) => typeof letter === 'string' && /^[a-z]$/.test(letter)) ? letters : null;
}

export function useRequestedTest(): void {
  const { pathname, state } = useLocation();
  const navigate = useNavigate();
  const pickTest = useTestOptions((options) => options.pickTest);

  useLayoutEffect(() => {
    const kind = requestedKind(state);
    if (!kind) return;
    pickTest(kind, requestedLetters(state));
    navigate(pathname, { replace: true, state: null });
  }, [state, pathname, navigate, pickTest]);
}
