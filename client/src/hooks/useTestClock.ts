import { useEffect, useState } from 'react';

import type { Run } from '../components/Test/run';

/** How often (ms) a running test's clock reads the time. */
const TICK_MS = 100;

/** What a test's clock shows. */
interface UseTestClockResult {
  /** What's left: whole seconds in a time test, rounded up as a timer shows them, or words in a words test. */
  left: number;
  /** Live net speed, whole, or null when it isn't read. */
  wpm: number | null;
}

/**
 * Reads a test's clock at a moment, from its typing time and words so far, which stand still while it's paused.
 * @param run - The test
 * @param now - The moment, as `performance.now()`
 * @param speed - Whether it reads the live speed too
 * @returns The seconds or words left, and the live speed or null
 */
function readClock(run: Run, now: number, speed: boolean): UseTestClockResult {
  const { engine, kind } = run;
  const left = kind.mode === 'time' ? Math.ceil((kind.length * 1000 - engine.activeMs(now)) / 1000) : kind.length - (engine.session.typed.length - 1);
  return { left, wpm: speed ? Math.round(engine.liveWpm(now)) : null };
}

/**
 * What a test's clock shows: the seconds or words left and the live speed.
 * @param run - The test
 * @param ticking - Whether it reads the test on each tick, as while it runs with something to show, redrawing only
 *   what shows it
 * @param speed - Whether it reads the live speed, which changes on almost every tick, so a clock without it redraws
 *   only as the count changes
 * @returns What the clock shows, exactly where it stopped while paused, and from its whole length for each new test
 */
export function useTestClock(run: Run, ticking: boolean, speed: boolean): UseTestClockResult {
  const [clock, setClock] = useState<UseTestClockResult | null>(null);

  // Its last reading goes as it stops, so a test that resumes never shows one from before the pause.
  useEffect(() => {
    if (!ticking) return;
    const timer = window.setInterval(() => {
      const { left, wpm } = readClock(run, performance.now(), speed);
      setClock((shown) => (shown?.left === left && shown.wpm === wpm ? shown : { left, wpm }));
    }, TICK_MS);
    return () => {
      window.clearInterval(timer);
      setClock(null);
    };
  }, [run, ticking, speed]);

  // Before its first tick, and while it isn't ticking, it reads the test itself.
  return ticking && clock ? clock : readClock(run, performance.now(), speed);
}
