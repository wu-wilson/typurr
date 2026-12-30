import { MAX_RAW, MAX_WPM, TIME_TEST_SLACK_MS, WORDS_TEST_MS } from '../constants';

import type { Mode } from '../constants';

interface TypingCounts {
  durationMs: number;
  correctChars: number;
  incorrectChars: number;
  extraChars: number;
  missedChars: number;
}

interface PlausibilityInput extends TypingCounts {
  mode: Mode;
  length: number;
  keyCounts: Record<string, [number, number]>;
}

export interface TypingResults {
  wpm: number;
  raw: number;
  accuracy: number;
}

type Implausibility = 'duration' | 'speed' | 'counts';

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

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

export function findImplausibility(test: PlausibilityInput, results: TypingResults): Implausibility | null {
  const fits =
    test.mode === 'time'
      ? Math.abs(test.durationMs - test.length * 1000) <= TIME_TEST_SLACK_MS
      : test.durationMs >= WORDS_TEST_MS.min;
  if (!fits) return 'duration';
  if (results.wpm > MAX_WPM || results.raw > MAX_RAW) return 'speed';

  const keys = Object.values(test.keyCounts);
  const presses = keys.reduce((sum, [pressed]) => sum + pressed, 0);
  const charsWithAKey = test.correctChars + test.incorrectChars;
  const typed = charsWithAKey + test.extraChars;
  if (typed === 0 || keys.some(([pressed, missed]) => missed > pressed) || presses < charsWithAKey) {
    return 'counts';
  }
  return null;
}
