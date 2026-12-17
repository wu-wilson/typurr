import { useEffect, useState } from 'react';

/**
 * Whether something has stayed true for a while, like a sign in still waiting on Google after 10 seconds.
 * @param active - True while it lasts
 * @param delayMs - How long it must last, in ms
 * @returns True once `active` has stayed true for the delay, and false again as soon as it ends
 */
export function useAfterDelay(active: boolean, delayMs: number): boolean {
  const [passed, setPassed] = useState(false);

  useEffect(() => {
    if (!active) {
      setPassed(false);
      return;
    }
    const timer = window.setTimeout(() => setPassed(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [active, delayMs]);

  // Gate on `active` too, so the render that ends it returns false before the reset effect runs.
  return active && passed;
}
