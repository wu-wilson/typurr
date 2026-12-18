import { MAX_RAW, MAX_WPM, TIME_TEST_SLACK_MS, WORDS_TEST_MS } from '../constants';

/** A test's character counts and typing time, which its results come from. */
interface TypingCounts {
  /** Typing time only, in ms, since a pause adds nothing. */
  durationMs: number;
  correctChars: number;
  incorrectChars: number;
  extraChars: number;
  missedChars: number;
}

/** What the plausibility checks read from a test. */
interface PlausibilityInput extends TypingCounts {
  mode: 'time' | 'words';
  length: number;
  /** `[presses, misses]` for each expected character. */
  keyCounts: Record<string, [number, number]>;
}

/** The speeds and accuracy the server computes, each to two decimals. */
export interface TypingResults {
  wpm: number;
  raw: number;
  accuracy: number;
}

/** Which plausibility check a test failed, for the logs. */
type Implausibility = 'duration' | 'speed' | 'counts';

/**
 * Round to two decimals, as results are stored and sent.
 * @param value - A result before rounding
 * @returns The value to two decimals
 */
export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Compute wpm, raw and accuracy from a test's counts, with the same formulas as the client's `lib/typing.ts`.
 * @param counts - The character counts and typing time
 * @returns wpm and raw in words of five characters a minute, and accuracy in percent (0 when nothing counts), each to two decimals
 */
export function computeResults(counts: TypingCounts): TypingResults {
  const minutes = counts.durationMs / 60000;
  const typed = counts.correctChars + counts.incorrectChars + counts.extraChars;
  const attempted = typed + counts.missedChars;
  return {
    wpm: round2(counts.correctChars / 5 / minutes),
    raw: round2(typed / 5 / minutes),
    accuracy: attempted > 0 ? round2((100 * counts.correctChars) / attempted) : 0,
  };
}

/**
 * Find the first plausibility check a test fails.
 * @param test - The test as sent, after its schema caps every number
 * @param results - The server's own results for it, from `computeResults`
 * @returns The failed check, or `null` when the test is plausible
 */
export function findImplausibility(test: PlausibilityInput, results: TypingResults): Implausibility | null {
  const fits =
    test.mode === 'time'
      ? Math.abs(test.durationMs - test.length * 1000) <= TIME_TEST_SLACK_MS
      : test.durationMs >= WORDS_TEST_MS.min && test.durationMs <= WORDS_TEST_MS.max;
  if (!fits) return 'duration';
  if (results.wpm > MAX_WPM || results.raw > MAX_RAW) return 'speed';

  // Extra characters have no expected character to count a press under, so presses only have to cover the rest.
  const keys = Object.values(test.keyCounts);
  const presses = keys.reduce((sum, [pressed]) => sum + pressed, 0);
  const typed = test.correctChars + test.incorrectChars + test.extraChars;
  if (typed === 0 || keys.some(([pressed, missed]) => missed > pressed) || presses < test.correctChars + test.incorrectChars) {
    return 'counts';
  }
  return null;
}
