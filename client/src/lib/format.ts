import type { TestKind } from '../types/test';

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

export function counted(count: number, noun: string): string {
  return `${count} ${count === 1 ? noun : `${noun}s`}`;
}

export function listed(items: readonly string[]): string {
  return items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items.at(-1)}` : (items[0] ?? '');
}
