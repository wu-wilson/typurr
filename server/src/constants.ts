export const KIBBLE_PER_TEST = 20;
export const EARNING_TESTS_PER_DAY = 5;
export const BOX_COST = 100;

export const STARTER_BOXES = [
  { rarity: 'common', look: 'light' },
  { rarity: 'common', look: 'dark' },
  { rarity: 'rare', look: null },
] as const;

export const SEATS = 8;
export const BASE_ODDS = { common: 70, rare: 25, legendary: 5 } as const;

export const MODES = ['time', 'words'] as const;
export type Mode = (typeof MODES)[number];
export const MODE_LENGTHS = { time: [15, 30, 60], words: [10, 25, 50, 100] } as const satisfies Record<Mode, readonly number[]>;
export const MAX_WPM = 300;
export const MAX_RAW = 500;
export const TIME_TEST_SLACK_MS = 1000;
export const WORDS_TEST_MS = { min: 1000, max: 60 * 60 * 1000 } as const;

export const CHALLENGE_DAYS = 7;
