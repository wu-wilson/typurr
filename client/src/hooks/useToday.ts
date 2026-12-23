import { useSyncExternalStore } from 'react';

import { localDay } from '../lib/time';

/** How often (ms) it looks at the clock. A timer set for midnight would run late once the device has slept. */
const LOOK_MS = 60_000;

/**
 * Looks at the clock again and again.
 * @param look - Reads the day
 * @returns Stops looking
 */
function followClock(look: () => void): () => void {
  const timer = window.setInterval(look, LOOK_MS);
  return () => window.clearInterval(timer);
}

/**
 * Tracks today on the device, so a page left open past midnight moves on to the new day within a minute.
 * @returns The local day as `YYYY-MM-DD`
 */
export function useToday(): string {
  return useSyncExternalStore(followClock, () => localDay(new Date()));
}
