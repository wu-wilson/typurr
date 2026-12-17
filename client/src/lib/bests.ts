import type { Best } from '../types/api';
import type { TestKind } from '../types/test';

/**
 * Whether two tests share a combination.
 * @param a - One test
 * @param b - The other
 * @returns True when their mode, length, punctuation and numbers all match
 */
export function sameKind(a: TestKind, b: TestKind): boolean {
  return a.mode === b.mode && a.length === b.length && a.punctuation === b.punctuation && a.numbers === b.numbers;
}

/**
 * Finds the best in one combination.
 * @param bests - One best per combination with a test
 * @param kind - The combination
 * @returns Its best wpm, or null before its first test
 */
export function bestFor(bests: readonly Best[], kind: TestKind): number | null {
  return bests.find((best) => sameKind(best, kind))?.wpm ?? null;
}

/**
 * Adds a test to the bests, keeping the higher wpm in its combination.
 * @param bests - One best per combination with a test
 * @param test - The test's combination and wpm
 * @returns The bests after it, the same list when it set no best
 */
export function withBest(bests: Best[], test: TestKind & { wpm: number }): Best[] {
  const previous = bestFor(bests, test);
  if (previous !== null && previous >= test.wpm) return bests;
  const best: Best = { mode: test.mode, length: test.length, punctuation: test.punctuation, numbers: test.numbers, wpm: test.wpm };
  return [...bests.filter((item) => !sameKind(item, test)), best];
}
