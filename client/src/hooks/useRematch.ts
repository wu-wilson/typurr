import { usePlayer } from '../store/player';
import { useTestOptions } from '../store/test';

import type { Rematch } from '../types/challenge';

export function useRematch(): Rematch | null {
  const sub = usePlayer((state) => state.sub);
  return useTestOptions(({ rematch }) => (rematch?.sub === sub ? rematch : null));
}
