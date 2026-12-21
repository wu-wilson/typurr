import type { KeyCounts } from '../../types/test';

/** The keyboard's three letter rows, as the key map draws them above its space bar. */
export const KEY_ROWS: readonly string[] = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

/** Tests a mode needs before the key map stops being an early guess. */
export const KEY_MAP_TESTS = 5;

/** A key's presses and misses, summed over its upper and lower case. */
export interface KeyStat {
  key: string;
  presses: number;
  misses: number;
  /** Misses over presses, 0 to 1. */
  rate: number;
}

/** The error rate that fills a key's bar in the list below the map. */
const FULL_BAR_RATE = 0.11;

/** Keys the list below the map repeats as numbers. */
const LISTED = 5;

/**
 * Sums the presses and misses of each key on the map, keeping the tricky ones.
 * @param keys - Presses and misses per expected character
 * @returns The keys missed more than once, so one slip never paints a key, by key, lowercased
 */
export function trickyKeys(keys: KeyCounts): Map<string, KeyStat> {
  const onMap = new Set(KEY_ROWS.join(''));
  const sums = new Map<string, [number, number]>();
  for (const [char, [presses, misses]] of Object.entries(keys)) {
    const key = char.toLowerCase();
    if (!onMap.has(key)) continue;
    const [sumPresses, sumMisses] = sums.get(key) ?? [0, 0];
    sums.set(key, [sumPresses + presses, sumMisses + misses]);
  }
  const tricky = new Map<string, KeyStat>();
  for (const [key, [presses, misses]] of sums) {
    if (misses > 1 && presses > 0) tricky.set(key, { key, presses, misses, rate: misses / presses });
  }
  return tricky;
}

/**
 * A tricky key's heat step: the look's tint, the warm middle step, then the accent's text color for the worst.
 * @param stat - The key
 * @param worstRate - The worst key's rate
 * @returns 1, 2 or 3
 */
export function heatStep(stat: KeyStat, worstRate: number): 1 | 2 | 3 {
  if (stat.rate >= (worstRate * 2) / 3) return 3;
  return stat.rate >= worstRate / 3 ? 2 : 1;
}

/**
 * The keys that trip you up most, worst first, as many as the list below the map repeats.
 * @param tricky - The tricky keys
 * @returns The worst keys
 */
export function worstKeys(tricky: ReadonlyMap<string, KeyStat>): KeyStat[] {
  return [...tricky.values()].sort((a, b) => b.rate - a.rate || b.misses - a.misses).slice(0, LISTED);
}

/**
 * A rate as people read it: 9%, or to one significant figure under one percent, like 0.4% or 0.03%.
 * @param rate - 0 to 1
 * @returns The percentage, which never rounds a missed key down to 0%, while 0.97% reads as 1%
 */
export function percent(rate: number): string {
  const value = rate * 100;
  return `${value < 1 ? Number(value.toPrecision(1)) : Math.round(value)}%`;
}

/**
 * How full a key's bar is in the list below the map.
 * @param rate - The key's error rate
 * @returns A width, 0 to 100 percent
 */
export function barWidth(rate: number): number {
  return Math.min(100, (rate / FULL_BAR_RATE) * 100);
}

/**
 * A tricky key's numbers, as its tip and its spoken name give them.
 * @param stat - The key
 * @returns How often it's missed, then out of how many presses
 */
export function keyLines(stat: KeyStat): [string, string] {
  return [`${stat.key} missed ${percent(stat.rate)} of the time`, `${stat.misses} of ${stat.presses} presses`];
}
