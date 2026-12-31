import { MODE_NAMES } from '../constants/typing';

import type { TestKind, TestLength } from '../types/test';

export function formatSpeed(wpm: number): string {
  return String(Math.round(wpm));
}

export function formatTenths(value: number): string {
  return String(Math.round(value * 10) / 10);
}

export function formatPercent(value: number): string {
  return `${formatTenths(value)}%`;
}

export function formatMode(kind: TestKind): string {
  return [kind.mode, kind.length, kind.punctuation && 'punctuation', kind.numbers && 'numbers'].filter(Boolean).join(' ');
}

export function formatLength({ mode, length }: TestLength): string {
  return `${length} ${MODE_NAMES[mode].unit}`;
}

export function withExtras({ punctuation, numbers }: TestKind): string {
  const extras = [punctuation && 'punctuation', numbers && 'numbers'].filter(Boolean).join(' and ');
  return extras ? ` with ${extras}` : '';
}

export function modePhrase(kind: TestKind): string {
  return `${formatLength(kind)}${withExtras(kind)}`;
}

export function shownName(name: string | null, midSentence = false): string {
  return name ?? (midSentence ? 'a friend' : 'A friend');
}

export function counted(count: number, noun: string): string {
  return `${count} ${count === 1 ? noun : `${noun}s`}`;
}

export function listed(items: readonly string[]): string {
  return items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items.at(-1)}` : (items[0] ?? '');
}
