// The economy and the limits the server checks. Keep in step with the client's `constants/economy.ts` and
// `constants/typing.ts`, and where they disagree, the server wins. `schema.sql` repeats the lengths, slots, seats and
// top speeds in its checks.

/** Kibble a test earns in one of its day's slots. */
export const KIBBLE_PER_TEST = 20;

/** Tests that earn on each local day. */
export const EARNING_TESTS_PER_DAY = 5;

/** Kibble a shop box costs. */
export const BOX_COST = 100;

/** What each starter box holds, in order: a common with a light look, a common with a dark look, and a rare of either. */
export const STARTER_BOXES = [
  { rarity: 'common', look: 'light' },
  { rarity: 'common', look: 'dark' },
  { rarity: 'rare', look: null },
] as const;

/** Seats in the cafe. */
export const SEATS = 8;

/** The shop's odds in whole percent while every rarity has a cat left to meet. */
export const BASE_ODDS = { common: 70, rare: 25, legendary: 5 } as const;

/** The lengths each mode allows: seconds for a time test, words for a words test. */
export const MODE_LENGTHS = { time: [15, 30, 60], words: [10, 25, 50, 100] } as const;

/** Fastest plausible wpm, which also keeps it inside its `numeric(5, 2)` column. */
export const MAX_WPM = 300;

/** Fastest plausible raw speed. */
export const MAX_RAW = 500;

/** How far a time test's duration may stray from its length, in ms. */
export const TIME_TEST_SLACK_MS = 1000;

/** The shortest and longest a words test may run, in ms. */
export const WORDS_TEST_MS = { min: 1000, max: 60 * 60 * 1000 } as const;
