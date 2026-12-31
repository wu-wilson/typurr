import { useMemo } from 'react';

import { useRematch } from './useRematch';
import { usePlayer } from '../store/player';
import { useTestOptions } from '../store/test';

import type { TestKind } from '../types/test';

export function useTestKind(): TestKind {
  const rematch = useRematch();
  const defaultTest = usePlayer((state) => state.settings.defaultTest);
  const picked = useTestOptions((state) => state.picked);
  const punctuation = useTestOptions((state) => state.punctuation);
  const numbers = useTestOptions((state) => state.numbers);
  const { mode, length } = picked ?? defaultTest;
  const chosen = useMemo(() => ({ mode, length, punctuation, numbers }), [mode, length, punctuation, numbers]);

  return rematch?.kind ?? chosen;
}
