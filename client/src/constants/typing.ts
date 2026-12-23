import type { Mode, TestKind } from '../types/test';

/** The lengths each mode offers: seconds for a time test, words for a words test (the server's `MODE_LENGTHS`). */
export const LENGTHS: Record<Mode, readonly number[]> = { time: [15, 30, 60], words: [10, 25, 50, 100] };

/** The two modes, in the order every picker shows them. */
export const MODES: readonly Mode[] = ['time', 'words'];

/** Each mode's name, which labels its lengths, and the unit a length is read out in, like 30 seconds. */
export const MODE_NAMES: Record<Mode, { name: string; unit: string }> = {
  time: { name: 'Time', unit: 'seconds' },
  words: { name: 'Words', unit: 'words' },
};

/** The modes as a segmented control's choices, Time then Words. */
export const MODE_OPTIONS = MODES.map((mode) => ({ value: mode, label: MODE_NAMES[mode].name }));

/**
 * A test's length with its unit, as the pickers and the share card name it.
 * @param test - The mode and length
 * @returns Like 30 seconds or 25 words
 */
export function formatLength({ mode, length }: Pick<TestKind, 'mode' | 'length'>): string {
  return `${length} ${MODE_NAMES[mode].unit}`;
}

/**
 * A mode's lengths as a segmented control's choices.
 * @param mode - The mode
 * @returns Each length as its number, read out in full, like 30 seconds
 */
export function lengthOptions(mode: Mode): { value: string; label: string; name: string }[] {
  return LENGTHS[mode].map((length) => ({ value: String(length), label: String(length), name: formatLength({ mode, length }) }));
}

/**
 * What a combination adds to its length, as a sentence names it, like 30 seconds with punctuation.
 * @param kind - The combination
 * @returns " with punctuation", " with numbers", both, or nothing
 */
export function withExtras({ punctuation, numbers }: TestKind): string {
  const extras = [punctuation && 'punctuation', numbers && 'numbers'].filter(Boolean).join(' and ');
  return extras ? ` with ${extras}` : '';
}

/**
 * A combination as a sentence names it, like 30 seconds or 100 words with punctuation.
 * @param kind - The combination
 * @returns The phrase
 */
export function modePhrase(kind: TestKind): string {
  return `${formatLength(kind)}${withExtras(kind)}`;
}

/** The test a phone opens on, until the player picks a default. */
export const PHONE_DEFAULT_TEST = { mode: 'time', length: 15 } as const;

/** The test a desktop opens on, until the player picks a default. */
export const DESKTOP_DEFAULT_TEST = { mode: 'time', length: 30 } as const;

/** How long (ms) a test can go without a key before it ends unsaved. Paused time doesn't count. */
export const IDLE_END_MS = 10_000;

/** The fastest wpm a test can claim (keep in sync with the server's plausibility limits). */
export const MAX_WPM = 300;

/** The fastest raw speed a test can claim (keep in sync with the server's plausibility limits). */
export const MAX_RAW = 500;

/** How far (ms) a time test's duration may stray from its length (keep in sync with the server's plausibility limits). */
export const TIME_TEST_SLACK_MS = 1000;

/** The shortest and longest (ms) a words test may run (keep in sync with the server's plausibility limits). */
export const WORDS_TEST_MS = { min: 1000, max: 60 * 60 * 1000 };
