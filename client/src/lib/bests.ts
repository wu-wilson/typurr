import type { Best } from '../types/api';
import type { TestKind } from '../types/test';

export function sameKind(a: TestKind, b: TestKind): boolean {
  return a.mode === b.mode && a.length === b.length && a.punctuation === b.punctuation && a.numbers === b.numbers;
}

export function bestFor(bests: readonly Best[], kind: TestKind): number | null {
  return bests.find((best) => sameKind(best, kind))?.wpm ?? null;
}

export function withBest(bests: Best[], test: TestKind & { wpm: number }): Best[] {
  const previous = bestFor(bests, test);
  if (previous !== null && previous >= test.wpm) return bests;
  const best: Best = { mode: test.mode, length: test.length, punctuation: test.punctuation, numbers: test.numbers, wpm: test.wpm };
  return [...bests.filter((item) => !sameKind(item, test)), best];
}
