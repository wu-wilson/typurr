import type { SecondTally } from './session';

/** A final second shorter than this joins the one before, so a sliver of a second can't swing the chart. */
const MIN_LAST_SECOND_MS = 500;

/** One second on the speed chart. */
export interface SpeedPoint {
  /** The second it ends, from 1. */
  second: number;
  /** Net speed over the test so far. */
  wpm: number;
  /** Raw speed within this second. */
  raw: number;
  errors: number;
}

/**
 * Works out each second's net and raw speed and its errors, for the chart and consistency.
 * @param seconds - The counts, one per second of typing time
 * @param durationMs - The test's typing time
 * @returns One point per second, from the first, with a short final second joined to the one before
 */
export function speedPoints(seconds: readonly SecondTally[], durationMs: number): SpeedPoint[] {
  const count = Math.max(1, seconds.length, Math.ceil(durationMs / 1000));
  const spans = Array.from({ length: count }, (_, index) => ({
    tally: { ...(seconds[index] ?? { presses: 0, errors: 0, correct: seconds.at(-1)?.correct ?? 0 }) },
    ms: Math.max(0, Math.min(1000, durationMs - index * 1000)),
  }));
  const last = spans[spans.length - 1];
  if (spans.length > 1 && last.ms < MIN_LAST_SECOND_MS) {
    spans.pop();
    const before = spans[spans.length - 1];
    before.ms += last.ms;
    before.tally = { presses: before.tally.presses + last.tally.presses, errors: before.tally.errors + last.tally.errors, correct: last.tally.correct };
  }
  let elapsed = 0;
  return spans.map(({ tally, ms }, index) => {
    elapsed += ms;
    return {
      second: index + 1,
      wpm: elapsed > 0 ? tally.correct / 5 / (elapsed / 60_000) : 0,
      raw: ms > 0 ? tally.presses / 5 / (ms / 60_000) : 0,
      errors: tally.errors,
    };
  });
}
