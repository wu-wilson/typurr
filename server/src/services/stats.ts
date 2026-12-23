import { query, snapshot } from './db';

import { HttpError } from '../lib/httpError';
import { round2 } from '../lib/typing';

import type { StatsQuery, StatsRange } from '../schemas/statsQuery';

/** What `GET /api/stats` answers for one combination of mode, length, punctuation and numbers over one range. */
interface Stats {
  /** Tests in the range. */
  testCount: number;
  /** Tests in each range, for the range picker. */
  counts: Record<StatsRange, number>;
  /** The range's highest wpm, when it was first reached and the cat worn, or `null` when the range holds no test. */
  best: { wpm: number; finishedAt: string; catId: string | null } | null;
  /** Averages over the range's last 10 tests, or `null` when it holds none. */
  last10: { wpm: number; accuracy: number; consistency: number } | null;
  /** Average wpm over the range's up to 10 tests before its last 10, or `null` when there are none. */
  previous10Wpm: number | null;
  /** The range's last 50 tests, oldest first. */
  recent: { wpm: number; raw: number }[];
  /** `[presses, misses]` for each key, summed over the range. */
  keys: Record<string, [number, number]>;
}

/** Tests the chart shows, and the two windows of ten the headline compares come from the newest of them. */
const RECENT_TESTS = 50;

/** The filter that selects one combination, which the stats index leads with. */
const COMBINATION = 'user_id = $1 AND mode = $2 AND length = $3 AND punctuation = $4 AND numbers = $5';

/** The combination's tests from `$6` on, a range of the stats index's last column. */
const IN_RANGE = `${COMBINATION} AND finished_at >= $6`;

/**
 * Write the SQL for the moment a local day starts in the account's zone.
 * @param day - SQL for the day's midnight as a local `timestamp`, beside the account's `time_zone`
 * @returns SQL for the `timestamptz`
 */
function startOf(day: string): string {
  // Where clocks fall back over midnight, as in the Azores and Cuba, a day has two and Postgres reads the later one, so
  // an hour after 11 the night before finds the first.
  return `least((${day}) AT TIME ZONE time_zone, (${day} - interval '1 hour') AT TIME ZONE time_zone + interval '1 hour')`;
}

/**
 * Average some numbers.
 * @param values - At least one number
 * @returns Their mean, to two decimals
 */
function mean(values: number[]): number {
  return round2(values.reduce((sum, value) => sum + value, 0) / values.length);
}

/**
 * Load the stats for one combination over one range, read from one snapshot so its parts agree.
 * @param userId - The account
 * @param statsQuery - The mode, length, punctuation and numbers on show, and the range, where a bounded one starts at
 *   local midnight in the account's zone, today or 6 or 29 days before
 * @returns The stats, empty with a `testCount` of 0 when the range holds no test, or a thrown public 401 when the
 *   account was deleted meanwhile
 */
export async function getStats(userId: number, { range, ...combination }: StatsQuery): Promise<Stats> {
  const params = [userId, combination.mode, combination.length, combination.punctuation, combination.numbers];
  return snapshot(async () => {
    const { rows: starts } = await query<Record<Exclude<StatsRange, 'all'>, Date>>(
      `SELECT ${startOf('day')} AS today, ${startOf("day - interval '6 days'")} AS "7d",
              ${startOf("day - interval '29 days'")} AS "30d"
         FROM (SELECT time_zone, date_trunc('day', now() AT TIME ZONE time_zone) AS day FROM users WHERE id = $1) AS local`,
      [userId],
    );
    if (starts.length === 0) throw new HttpError(401, 'Not signed in');
    const { today, '7d': week, '30d': month } = starts[0];
    // All time is a range too, from `-infinity`, so the range's three queries below read it like any other.
    const since = range === 'all' ? '-infinity' : starts[0][range];

    const { rows: counted } = await query<Record<StatsRange, number>>(
      `SELECT count(*) FILTER (WHERE finished_at >= $6) AS today, count(*) FILTER (WHERE finished_at >= $7) AS "7d",
              count(*) FILTER (WHERE finished_at >= $8) AS "30d", count(*) AS "all"
         FROM tests WHERE ${COMBINATION}`,
      [...params, today, week, month],
    );
    // The best is found in the index alone, and then its own row gives its cat.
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
        WHERE ${IN_RANGE} ORDER BY finished_at DESC LIMIT $7`,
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
