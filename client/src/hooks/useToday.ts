import { useSyncExternalStore } from 'react';

import { localDay } from '../lib/time';

const LOOK_MS = 60_000;

function followClock(look: () => void): () => void {
  const timer = window.setInterval(look, LOOK_MS);
  return () => window.clearInterval(timer);
}

export function useToday(): string {
  return useSyncExternalStore(followClock, () => localDay(new Date()));
}
