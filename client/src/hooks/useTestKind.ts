import { useMemo } from 'react';

import { usePlayer } from '../store/player';
import { useTestOptions } from '../store/test';

import type { TestKind } from '../types/test';

/**
 * The test to load next: the words card's pick this visit, or Settings' Default test, with punctuation and numbers.
 * @returns The combination, which a personal best belongs to
 */
export function useTestKind(): TestKind {
  const defaultTest = usePlayer((state) => state.settings.defaultTest);
  const picked = useTestOptions((state) => state.picked);
  const punctuation = useTestOptions((state) => state.punctuation);
  const numbers = useTestOptions((state) => state.numbers);
  const { mode, length } = picked ?? defaultTest;

  return useMemo(() => ({ mode, length, punctuation, numbers }), [mode, length, punctuation, numbers]);
}
