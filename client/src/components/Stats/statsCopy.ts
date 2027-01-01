import { KEY_MAP_TESTS } from './keyHeat';

import { counted, formatLength, modePhrase, withExtras } from '../../lib/format';
import { localDay, spokenDate } from '../../lib/time';

import type { LENGTHS } from '../../constants/typing';
import type { StatsRange } from '../../types/api';
import type { TestKind } from '../../types/test';

export const RANGES: readonly StatsRange[] = ['today', '7d', '30d', 'all'];

export const RANGE_NAMES: Record<StatsRange, string> = { today: 'Today', '7d': 'Last 7 days', '30d': 'Last 30 days', all: 'All time' };

export const RANGE_SHORT: Record<StatsRange, string> = { today: 'Today', '7d': '7 days', '30d': '30 days', all: 'All time' };

const RANGE_ENDINGS: Record<StatsRange, string> = { today: ' today', '7d': ' in the last 7 days', '30d': ' in the last 30 days', all: '' };

const WORDS_TEST_TIME: Record<number, string> = {
  10: 'about 10 seconds',
  25: 'about 30 seconds',
  50: 'about a minute',
  100: 'about two minutes',
} satisfies Record<(typeof LENGTHS.words)[number], string>;

const DAY_MS = 86_400_000;

const DATE_AFTER_DAYS = 30;

function typingTime(ms: number): string {
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return 'under a minute';
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const hourPart = hours > 0 ? counted(hours, 'hour') : '';
  const minutePart = rest > 0 ? counted(rest, 'minute') : '';
  return [hourPart, minutePart].filter(Boolean).join(' ');
}

export function totalsLine(tests: number, ms: number): string {
  return `${counted(tests, 'test')}, ${typingTime(ms)} typing`;
}

export function rangeCount(range: StatsRange, count: number): string {
  return `${RANGE_NAMES[range]}, ${counted(count, 'test')}`;
}

export function testsIn(range: StatsRange, count: number): string {
  return `${counted(count, 'test')}${RANGE_ENDINGS[range]}`;
}

export function fillsIn(range: StatsRange): string {
  return `The map fills in after ${KEY_MAP_TESTS} tests${range === 'all' ? ' in a mode' : RANGE_ENDINGS[range]}.`;
}

export function earlyGuess(count: number, kind: TestKind, range: StatsRange): string {
  return `${count} so far at ${modePhrase(kind)}${RANGE_ENDINGS[range]}, so these are early guesses.`;
}

export function firstTestCopy(kind: TestKind, range: StatsRange): { title: string; body: string; button: string } {
  const unit = kind.mode === 'time' ? 'second' : 'word';
  const takes = kind.mode === 'time' ? (kind.length === 60 ? 'a minute' : formatLength(kind)) : WORDS_TEST_TIME[kind.length];
  const tried = range !== 'all';
  return {
    title: `No ${kind.length} ${unit} tests${withExtras(kind)}${tried ? RANGE_ENDINGS[range] : ' yet'}`,
    body: tried ? `Your older ones are under All time. A new one takes ${takes}.` : `Your first one sets the best. It takes ${takes}.`,
    button: `Try ${formatLength(kind)}`,
  };
}

export function whenAgo(time: string): string {
  const days = Math.round((Date.parse(localDay(new Date())) - Date.parse(localDay(time))) / DAY_MS);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  return days > DATE_AFTER_DAYS ? `on ${spokenDate(time)}` : `${days} days ago`;
}
