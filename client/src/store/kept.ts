import { usePlayer } from './player';

export function keepForAccount<T>(): Map<string, T> {
  const kept = new Map<string, T>();
  usePlayer.subscribe((state, before) => {
    if (state.sub !== before.sub) kept.clear();
  });
  return kept;
}
