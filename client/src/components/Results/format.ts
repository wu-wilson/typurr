import { MODE_NAMES } from '../../constants/typing';

import type { TestKind } from '../../types/test';

/**
 * A speed as the screens show it, whole.
 * @param wpm - Words per minute
 * @returns The whole number
 */
export function formatSpeed(wpm: number): string {
  return String(Math.round(wpm));
}

/**
 * A percent's figure to one decimal, dropping a trailing .0 so 97 reads as 97.
 * @param value - 0 to 100
 * @returns Like 96.4 or 97
 */
export function formatTenths(value: number): string {
  return String(Math.round(value * 10) / 10);
}

/**
 * Accuracy or consistency as a percent to one decimal, dropping a trailing .0 so 97 reads as 97%.
 * @param value - 0 to 100
 * @returns Like 96.4% or 97%
 */
export function formatPercent(value: number): string {
  return `${formatTenths(value)}%`;
}

/**
 * A test's length with its unit, as a best, the share card and Stats' sentences name it.
 * @param kind - The combination
 * @returns Like 30 seconds or 25 words
 */
export function formatLength(kind: TestKind): string {
  return `${kind.length} ${MODE_NAMES[kind.mode].unit}`;
}

/**
 * The mode as the results' facts row shows it, with punctuation and numbers when they were on.
 * @param kind - The combination
 * @returns Like time 30, or words 25 punctuation
 */
export function formatMode(kind: TestKind): string {
  return [kind.mode, kind.length, kind.punctuation && 'punctuation', kind.numbers && 'numbers'].filter(Boolean).join(' ');
}
