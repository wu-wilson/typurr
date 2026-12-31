import type { Mode } from '../types/test';

export const LENGTHS: Record<Mode, readonly number[]> = { time: [15, 30, 60], words: [10, 25, 50, 100] };

export const MODES: readonly Mode[] = ['time', 'words'];

export const MODE_NAMES: Record<Mode, { name: string; unit: string }> = {
  time: { name: 'Time', unit: 'seconds' },
  words: { name: 'Words', unit: 'words' },
};

export const MODE_OPTIONS = MODES.map((mode) => ({ value: mode, label: MODE_NAMES[mode].name }));

export const PHONE_DEFAULT_TEST = { mode: 'time', length: 15 } as const;
export const DESKTOP_DEFAULT_TEST = { mode: 'time', length: 30 } as const;

export const IDLE_END_MS = 10_000;

export const MAX_WPM = 300;
export const MAX_RAW = 500;
export const TIME_TEST_SLACK_MS = 1000;
export const WORDS_TEST_MS = { min: 1000, max: 60 * 60 * 1000 };
