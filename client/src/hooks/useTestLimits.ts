import { useEffect } from 'react';

/** How often (ms) a running test checks its limits. */
const TICK_MS = 100;

/**
 * Checks a running test against its limits on every tick.
 * @param running - Whether a test is running now
 * @param endAtLimit - Ends the test if it has reached a limit by the moment it's given
 */
export function useTestLimits(running: boolean, endAtLimit: (now: number) => void): void {
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => endAtLimit(performance.now()), TICK_MS);
    return () => window.clearInterval(timer);
  }, [running, endAtLimit]);
}
