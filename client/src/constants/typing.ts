import type { Mode, TestKind } from '../types/test';

export const LENGTHS: Record<Mode, readonly number[]> = { time: [15, 30, 60], words: [10, 25, 50, 100] };

export const MODES: readonly Mode[] = ['time', 'words'];

export const MODE_NAMES: Record<Mode, { name: string; unit: string }> = {
  time: { name: 'Time', unit: 'seconds' },
  words: { name: 'Words', unit: 'words' },
};

export const MODE_OPTIONS = MODES.map((mode) => ({ value: mode, label: MODE_NAMES[mode].name }));

export function formatLength({ mode, length }: Pick<TestKind, 'mode' | 'length'>): string {
  return `${length} ${MODE_NAMES[mode].unit}`;
}

export function lengthOptions(mode: Mode): { value: string; label: string; name: string }[] {
  return LENGTHS[mode].map((length) => ({ value: String(length), label: String(length), name: formatLength({ mode, length }) }));
}

export function withExtras({ punctuation, numbers }: TestKind): string {
  const extras = [punctuation && 'punctuation', numbers && 'numbers'].filter(Boolean).join(' and ');
  return extras ? ` with ${extras}` : '';
}

export function modePhrase(kind: TestKind): string {
  return `${formatLength(kind)}${withExtras(kind)}`;
}

export const PHONE_DEFAULT_TEST = { mode: 'time', length: 15 } as const;

export const DESKTOP_DEFAULT_TEST = { mode: 'time', length: 30 } as const;

export const IDLE_END_MS = 10_000;

export const MAX_WPM = 300;

export const MAX_RAW = 500;

export const TIME_TEST_SLACK_MS = 1000;

export const WORDS_TEST_MS = { min: 1000, max: 60 * 60 * 1000 };
