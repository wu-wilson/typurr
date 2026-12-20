import { KEY_MAP_TESTS } from './keyHeat';
import { counted } from '../Notices/copy';
import { formatLength } from '../Results/format';

import { localDay } from '../../lib/time';

import { withExtras } from '../../constants/typing';

import type { StatsRange } from '../../types/api';
import type { TestKind } from '../../types/test';

/** The ranges in the picker's order. */
export const RANGES: readonly StatsRange[] = ['today', '7d', '30d', 'all'];

/** Each range's name, as the picker and the chart's title give it. */
export const RANGE_NAMES: Record<StatsRange, string> = { today: 'Today', '7d': 'Last 7 days', '30d': 'Last 30 days', all: 'All time' };

/** Each range's short name, as a phone's picker shows the one chosen, so it fits beside the checkboxes. */
export const RANGE_SHORT: Record<StatsRange, string> = { today: 'Today', '7d': '7 days', '30d': '30 days', all: 'All time' };

/** How a sentence ends with each range, like 3 so far at 30 seconds today. All time needs no words. */
const RANGE_ENDINGS: Record<StatsRange, string> = { today: ' today', '7d': ' in the last 7 days', '30d': ' in the last 30 days', all: '' };

/** How long a words test takes at an easy pace, said plainly so a first one doesn't feel like a commitment. */
const WORDS_TAKE: Record<number, string> = { 10: 'about 10 seconds', 25: 'about 25 seconds', 50: 'under a minute', 100: 'about a minute and a half' };

const DAY_MS = 86_400_000;

/** Days past which a best says its date instead of how long ago. */
const DATE_AFTER_DAYS = 30;

/**
 * Says time spent typing in hours and minutes.
 * @param ms - The time in ms
 * @returns Like 1 hour 40 minutes, or under a minute
 */
function typingTime(ms: number): string {
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return 'under a minute';
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const hourPart = hours > 0 ? `${hours} ${hours === 1 ? 'hour' : 'hours'}` : '';
  const minutePart = rest > 0 ? `${rest} ${rest === 1 ? 'minute' : 'minutes'}` : '';
  return [hourPart, minutePart].filter(Boolean).join(' ');
}

/**
 * Every test in every mode and the time spent typing, like 342 tests, 6 hours 12 minutes typing.
 * @param tests - Tests the account has typed
 * @param ms - Their typing time in ms
 * @returns The line
 */
export function totalsLine(tests: number, ms: number): string {
  return `${counted(tests, 'test')}, ${typingTime(ms)} typing`;
}

/**
 * A combination as a sentence names it, like 30 seconds or 100 words with punctuation.
 * @param kind - The combination
 * @returns The phrase
 */
export function modePhrase(kind: TestKind): string {
  return `${formatLength(kind)}${withExtras(kind)}`;
}

/**
 * A range and the tests it holds, like Today, 3 tests.
 * @param range - The range
 * @param count - Tests it holds
 * @returns The phrase, in place of Last 50 tests over the chart, or last 10 tests on the cards, in a range with fewer
 */
export function rangeCount(range: StatsRange, count: number): string {
  return `${RANGE_NAMES[range]}, ${counted(count, 'test')}`;
}

/**
 * A count of tests with the range they fall in, like 3 tests today, or just 12 tests for all time.
 * @param range - The range
 * @param count - Tests it holds
 * @returns The phrase
 */
export function testsIn(range: StatsRange, count: number): string {
  return `${counted(count, 'test')}${RANGE_ENDINGS[range]}`;
}

/**
 * The key map's rule for when it stops guessing: after 5 tests in a mode, or in a range short of all time.
 * @param range - The range on show
 * @returns The sentence
 */
export function fillsIn(range: StatsRange): string {
  return `The map fills in after ${KEY_MAP_TESTS} tests${range === 'all' ? ' in a mode' : RANGE_ENDINGS[range]}.`;
}

/**
 * How far an early key map has come, like 3 so far at 30 seconds today, so these are early guesses.
 * @param count - Tests in the range
 * @param kind - The combination
 * @param range - The range on show
 * @returns The sentence
 */
export function earlyGuess(count: number, kind: TestKind, range: StatsRange): string {
  return `${count} so far at ${modePhrase(kind)}${RANGE_ENDINGS[range]}, so these are early guesses.`;
}

/**
 * The chart's lines with no test to draw, saying how long a test takes and naming it on the button.
 * @param kind - The combination
 * @param range - The empty range, whose lines say the older tests are under All time, or all time for a mode never
 *   tried, whose lines say what the first test does
 * @returns The heading, the line under it and the button's label
 */
export function firstTestCopy(kind: TestKind, range: StatsRange): { title: string; body: string; button: string } {
  const unit = kind.mode === 'time' ? 'second' : 'word';
  const takes = kind.mode === 'time' ? (kind.length === 60 ? 'a minute' : `${kind.length} seconds`) : WORDS_TAKE[kind.length];
  const tried = range !== 'all';
  return {
    title: `No ${kind.length} ${unit} tests${withExtras(kind)}${tried ? RANGE_ENDINGS[range] : ' yet'}`,
    body: tried ? `Your older ones are under All time. A new one takes ${takes}.` : `Your first one sets the best. It takes ${takes}.`,
    button: `Try ${kind.length} ${unit}s`,
  };
}

/**
 * A spoken date, like December 1, with the year only when it isn't this one.
 * @param time - When, as ISO time
 * @returns The date on the device's clock
 */
export function spokenDate(time: string): string {
  const date = new Date(time);
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: sameYear ? undefined : 'numeric' });
}

/**
 * When a best was set, as people say it: today, yesterday, 2 days ago, or its date after a month.
 * @param time - When, as ISO time
 * @returns The phrase
 */
export function whenAgo(time: string): string {
  const days = Math.round((Date.parse(localDay(new Date())) - Date.parse(localDay(time))) / DAY_MS);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  return days > DATE_AFTER_DAYS ? `on ${spokenDate(time)}` : `${days} days ago`;
}
