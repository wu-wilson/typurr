import { quietSecond } from './session';

import { wordsPerMinute } from '../../lib/typing';

import type { SecondTally } from './session';

const MIN_LAST_SECOND_MS = 500;

export interface SpeedPoint {
  second: number;
  wpm: number;
  raw: number;
  errors: number;
}

export function wholeSpeeds(points: readonly SpeedPoint[]): number[] {
  return points.map((point) => Math.round(point.wpm));
}

export function speedPoints(seconds: readonly SecondTally[], durationMs: number): SpeedPoint[] {
  const count = Math.max(seconds.length, Math.ceil(durationMs / 1000));
  const spans = Array.from({ length: count }, (_, index) => ({
    tally: seconds[index] ?? quietSecond(seconds),
    ms: Math.max(0, Math.min(1000, durationMs - index * 1000)),
  }));
  const last = spans[spans.length - 1];
  if (spans.length > 1 && last.ms < MIN_LAST_SECOND_MS) {
    spans.pop();
    const before = spans[spans.length - 1];
    before.ms += last.ms;
    before.tally = { presses: before.tally.presses + last.tally.presses, errors: before.tally.errors + last.tally.errors, correctSoFar: last.tally.correctSoFar };
  }
  let elapsed = 0;
  return spans.map(({ tally, ms }, index) => {
    elapsed += ms;
    return {
      second: index + 1,
      wpm: wordsPerMinute(tally.correctSoFar, elapsed),
      raw: wordsPerMinute(tally.presses, ms),
      errors: tally.errors,
    };
  });
}
