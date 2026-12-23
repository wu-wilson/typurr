import type { TestKind } from '../types/test';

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
 * The mode as the results' facts row shows it, with punctuation and numbers when they were on.
 * @param kind - The combination
 * @returns Like time 30, or words 25 punctuation
 */
export function formatMode(kind: TestKind): string {
  return [kind.mode, kind.length, kind.punctuation && 'punctuation', kind.numbers && 'numbers'].filter(Boolean).join(' ');
}

/**
 * A count with its noun, like 1 cat or 3 cats.
 * @param count - How many
 * @param noun - The singular noun, which takes an s for any other count
 * @returns The count and the noun
 */
export function counted(count: number, noun: string): string {
  return `${count} ${count === 1 ? noun : `${noun}s`}`;
}

/**
 * Lists words the way a sentence does, like Miso and Soot, or 3 cats, 40 kibble and 12 tests.
 * @param items - The words, in order
 * @returns The list, or nothing for none
 */
export function listed(items: readonly string[]): string {
  return items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items.at(-1)}` : (items[0] ?? '');
}
