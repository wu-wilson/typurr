import { MAX_RAW, MAX_WPM, WORDS_TEST_MS } from '../constants/typing';

import type { TestInput } from '../types/test';

export interface CharCounts {
  correctChars: number;
  incorrectChars: number;
  extraChars: number;
  missedChars: number;
}

export interface TestNumbers {
  wpm: number;
  raw: number;
  accuracy: number;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function wordsPerMinute(chars: number, ms: number): number {
  return ms > 0 ? chars / 5 / (ms / 60_000) : 0;
}

export function countChars(words: readonly string[], typed: readonly string[]): CharCounts {
  const counts: CharCounts = { correctChars: 0, incorrectChars: 0, extraChars: 0, missedChars: 0 };
  typed.forEach((attempt, i) => {
    const word = words[i] ?? '';
    const movedPast = i < typed.length - 1;
    for (let j = 0; j < Math.min(attempt.length, word.length); j++) {
      if (attempt[j] === word[j]) counts.correctChars++;
      else counts.incorrectChars++;
    }
    counts.extraChars += Math.max(0, attempt.length - word.length);
    if (movedPast) {
      counts.missedChars += Math.max(0, word.length - attempt.length);
      if (attempt === word) counts.correctChars++;
    }
  });
  return counts;
}

export function testNumbers(counts: CharCounts & { durationMs: number }): TestNumbers {
  const typed = counts.correctChars + counts.incorrectChars + counts.extraChars;
  const all = typed + counts.missedChars;
  return {
    wpm: round2(wordsPerMinute(counts.correctChars, counts.durationMs)),
    raw: round2(wordsPerMinute(typed, counts.durationMs)),
    accuracy: all > 0 ? round2((100 * counts.correctChars) / all) : 0,
  };
}

export function consistency(rawPerSecond: readonly number[]): number {
  const mean = rawPerSecond.reduce((sum, value) => sum + value, 0) / rawPerSecond.length;
  if (mean <= 0) return 0;
  const variance = rawPerSecond.reduce((sum, value) => sum + (value - mean) ** 2, 0) / rawPerSecond.length;
  return round2(Math.max(0, 100 * (1 - Math.sqrt(variance) / mean)));
}

export function isPlausible(input: TestInput): boolean {
  const { mode, durationMs } = input;
  const { wpm, raw } = testNumbers(input);
  const durationFits = mode === 'time' || (durationMs >= WORDS_TEST_MS.min && durationMs <= WORDS_TEST_MS.max);
  return durationFits && wpm <= MAX_WPM && raw <= MAX_RAW;
}
