import type { KeyCounts } from '../../types/test';

export const KEY_ROWS: readonly string[] = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

export const KEY_MAP_TESTS = 5;

export interface KeyStat {
  key: string;
  presses: number;
  misses: number;
  rate: number;
  shareOfWorst: number;
}

const MAX_LISTED = 5;

export function trickyKeys(keys: KeyCounts): Map<string, KeyStat> {
  const onMap = new Set(KEY_ROWS.join(''));
  const sums = new Map<string, [number, number]>();
  for (const [char, [presses, misses]] of Object.entries(keys)) {
    const key = char.toLowerCase();
    if (!onMap.has(key)) continue;
    const [sumPresses, sumMisses] = sums.get(key) ?? [0, 0];
    sums.set(key, [sumPresses + presses, sumMisses + misses]);
  }
  const tricky = [...sums]
    .filter(([, [, misses]]) => misses > 1)
    .map(([key, [presses, misses]]) => ({ key, presses, misses, rate: misses / presses }));
  const worstRate = Math.max(...tricky.map(({ rate }) => rate));
  return new Map(tricky.map((stat) => [stat.key, { ...stat, shareOfWorst: stat.rate / worstRate }]));
}

export function heatStep({ shareOfWorst }: KeyStat): 1 | 2 | 3 {
  if (shareOfWorst >= 2 / 3) return 3;
  return shareOfWorst >= 1 / 3 ? 2 : 1;
}

export function worstKeys(tricky: ReadonlyMap<string, KeyStat>): KeyStat[] {
  return [...tricky.values()].sort((a, b) => b.rate - a.rate || b.misses - a.misses).slice(0, MAX_LISTED);
}

export function percent(rate: number): string {
  const value = rate * 100;
  return `${value < 1 ? Number(value.toPrecision(1)) : Math.round(value)}%`;
}

export function keyLines(stat: KeyStat): [string, string] {
  return [`${stat.key} missed ${percent(stat.rate)} of the time`, `${stat.misses} of ${stat.presses} presses`];
}
