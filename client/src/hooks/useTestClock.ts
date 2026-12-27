import { useEffect, useState } from 'react';

import type { Run } from '../components/Test/run';

const TICK_MS = 100;

interface UseTestClockResult {
  left: number;
  wpm: number | null;
}

function readClock(run: Run, now: number, speed: boolean): UseTestClockResult {
  const { engine, kind } = run;
  const left = kind.mode === 'time' ? Math.ceil((kind.length * 1000 - engine.activeMs(now)) / 1000) : kind.length - (engine.session.typed.length - 1);
  return { left, wpm: speed ? Math.round(engine.liveWpm(now)) : null };
}

export function useTestClock(run: Run, ticking: boolean, speed: boolean): UseTestClockResult {
  const [clock, setClock] = useState<UseTestClockResult | null>(null);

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

  return ticking && clock ? clock : readClock(run, performance.now(), speed);
}
