import { useEffect, useRef } from 'react';

import { IDLE_END_MS } from '../constants/typing';

import type { Run } from '../components/Test/run';

/** How often (ms) a running test checks its limits. */
const TICK_MS = 100;

/**
 * Ends a running test at its limits, which count typing time only.
 * @param run - The test
 * @param running - Whether it's running now
 * @param onOver - Ends it when the time runs out, with the moment it was noticed
 * @param onIdle - Ends it unsaved after 10 seconds without a key
 */
export function useTestLimits(run: Run, running: boolean, onOver: (now: number) => void, onIdle: () => void): void {
  const handlers = useRef({ onOver, onIdle });

  useEffect(() => {
    handlers.current = { onOver, onIdle };
  });

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      const now = performance.now();
      if (run.engine.over(now)) handlers.current.onOver(now);
      else if (run.engine.idleMs(now) >= IDLE_END_MS) handlers.current.onIdle();
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [run, running]);
}
