import { query, snapshot } from './db';
import { DAY_ZONE } from './users';

import { HttpError } from '../lib/httpError';
import { round2 } from '../lib/typing';

import type { StatsQuery, StatsRange } from '../schemas/statsQuery';

interface Stats {
  testCount: number;
  counts: Record<StatsRange, number>;
  best: { wpm: number; finishedAt: string; catId: string | null } | null;
  last10: { wpm: number; accuracy: number; consistency: number } | null;
  previous10Wpm: number | null;
  recent: { wpm: number; raw: number }[];
  keys: Record<string, [number, number]>;
}

const RECENT_TESTS = 50;

const COMBINATION = 'user_id = $1 AND mode = $2 AND length = $3 AND punctuation = $4 AND numbers = $5 AND word_list = $6';
const IN_RANGE = `${COMBINATION} AND finished_at >= $7`;

function firstMidnight(day: string): string {
  const lastMidnight = `(${day}) AT TIME ZONE day_zone`;
  const hourAfterElevenPm = `(${day} - interval '1 hour') AT TIME ZONE day_zone + interval '1 hour'`;
  return `least(${lastMidnight}, ${hourAfterElevenPm})`;
}

function mean(values: number[]): number {
  return round2(values.reduce((sum, value) => sum + value, 0) / values.length);
}

export async function getStats(userId: number, { mode, length, punctuation, numbers, wordList, range }: StatsQuery): Promise<Stats> {
  const params = [userId, mode, length, punctuation, numbers, wordList];
  return snapshot(async () => {
    const { rows: starts } = await query<Record<Exclude<StatsRange, 'all'>, Date>>(
      `SELECT ${firstMidnight('day')} AS today, ${firstMidnight("day - interval '6 days'")} AS "7d",
              ${firstMidnight("day - interval '29 days'")} AS "30d"
         FROM (SELECT ${DAY_ZONE} AS day_zone, date_trunc('day', now() AT TIME ZONE ${DAY_ZONE}) AS day
                 FROM users WHERE id = $1) AS local`,
      [userId],
    );
    if (starts.length === 0) throw new HttpError(401, 'Not signed in');
    const { today, '7d': week, '30d': month } = starts[0];
    const since = range === 'all' ? '-infinity' : starts[0][range];

    const { rows: counted } = await query<Record<StatsRange, number>>(
      `SELECT count(*) FILTER (WHERE finished_at >= $7) AS today, count(*) FILTER (WHERE finished_at >= $8) AS "7d",
              count(*) FILTER (WHERE finished_at >= $9) AS "30d", count(*) AS "all"
         FROM tests WHERE ${COMBINATION}`,
      [...params, today, week, month],
    );
    const { rows: headline } = await query<{ wpm: number; finished_at: Date; cat_id: string | null }>(
      `WITH best AS (
         SELECT wpm, finished_at FROM tests WHERE ${IN_RANGE} ORDER BY wpm DESC, finished_at LIMIT 1
       )
       SELECT best.wpm, best.finished_at,
              (SELECT cat_id FROM tests WHERE ${COMBINATION} AND finished_at = best.finished_at AND wpm = best.wpm LIMIT 1) AS cat_id
         FROM best`,
      [...params, since],
    );
    const { rows: recent } = await query<{ wpm: number; raw_wpm: number; accuracy: number; consistency: number }>(
      `SELECT wpm, raw_wpm, accuracy, consistency FROM tests
        WHERE ${IN_RANGE} ORDER BY finished_at DESC LIMIT $8`,
      [...params, since, RECENT_TESTS],
    );
    const { rows: keys } = await query<{ key: string; presses: number; misses: number }>(
      `SELECT k.key, sum((k.counts ->> 0)::int) AS presses, sum((k.counts ->> 1)::int) AS misses
         FROM tests CROSS JOIN LATERAL jsonb_each(tests.key_counts) AS k(key, counts)
        WHERE ${IN_RANGE} GROUP BY k.key ORDER BY k.key`,
      [...params, since],
    );

    const counts = counted[0];
    const best = headline.at(0);
    const last10 = recent.slice(0, 10);
    const previous10 = recent.slice(10, 20);
    return {
      testCount: counts[range],
      counts,
      best: best ? { wpm: best.wpm, finishedAt: best.finished_at.toISOString(), catId: best.cat_id } : null,
      last10:
        last10.length === 0
          ? null
          : {
              wpm: mean(last10.map((test) => test.wpm)),
              accuracy: mean(last10.map((test) => test.accuracy)),
              consistency: mean(last10.map((test) => test.consistency)),
            },
      previous10Wpm: previous10.length === 0 ? null : mean(previous10.map((test) => test.wpm)),
      recent: recent.map((test) => ({ wpm: test.wpm, raw: test.raw_wpm })).reverse(),
      keys: Object.fromEntries(keys.map((key): [string, [number, number]] => [key.key, [key.presses, key.misses]])),
    };
  });
}
