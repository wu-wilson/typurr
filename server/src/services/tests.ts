import { query, transaction } from './db';
import { countKibble, lockUser } from './users';

import { firstFree } from '../lib/firstFree';
import { computeResults, findImplausibility, round2 } from '../lib/typing';

import { EARNING_TESTS_PER_DAY } from '../constants';

import type { LockedUser } from './users';
import type { TypingResults } from '../lib/typing';
import type { TestInput } from '../schemas/testInput';

/** A test's result, the same every time it's read back. */
interface TestResult extends TypingResults {
  /** `duplicate` carries the first result, read back from the test's row. */
  status: 'saved' | 'refused' | 'duplicate';
  /** Which of its local day's five slots it took, or `null` when it earned nothing. */
  earnSlot: number | null;
  /** Whether it was a new best for its combination when saved. */
  best: boolean;
}

/** What `POST /api/tests` answers. */
interface SaveAnswer {
  result: TestResult;
  /** The balance after the test. */
  kibble: number;
  /** 0 to 5, on today in the account's zone. */
  earnsLeftToday: number;
}

/** A local day's earning slot. */
interface Earning {
  /** `YYYY-MM-DD` in the account's zone. */
  date: string;
  slot: number;
}

/** Answer for a refused test, which saves nothing, with zeroed results. */
const REFUSED: TestResult = { status: 'refused', wpm: 0, raw: 0, accuracy: 0, earnSlot: null, best: false };

/**
 * Read back a test the account already saved under this id.
 * @param userId - The account
 * @param clientId - The id the browser gave the test
 * @returns Its first result as a duplicate, or `null` when no test has that id
 */
async function findSavedTest(userId: number, clientId: string): Promise<TestResult | null> {
  const { rows } = await query<{
    wpm: number;
    raw_wpm: number;
    accuracy: number;
    earn_slot: number | null;
    was_best: boolean;
  }>(
    'SELECT wpm, raw_wpm, accuracy, earn_slot, was_best FROM tests WHERE user_id = $1 AND client_id = $2',
    [userId, clientId],
  );
  if (rows.length === 0) return null;
  const row = rows[0];
  return {
    status: 'duplicate',
    wpm: row.wpm,
    raw: row.raw_wpm,
    accuracy: row.accuracy,
    earnSlot: row.earn_slot,
    best: row.was_best,
  };
}

/**
 * Find the first free earning slot on the account's today, inside a `transaction` holding its lock.
 * @param userId - The account
 * @param timeZone - The account's zone, which Postgres knows
 * @returns Today's date and the lowest free slot from 1 to 5, or `null` when all five are used
 */
async function freeEarning(userId: number, timeZone: string): Promise<Earning | null> {
  // now() is the transaction's start, the same moment the test's `finished_at` takes.
  const { rows } = await query<{ day: string; used: number[] }>(
    `SELECT local.day, ARRAY(SELECT earn_slot FROM tests WHERE user_id = $1 AND earn_date = local.day) AS used
       FROM (SELECT (now() AT TIME ZONE $2)::date AS day) AS local`,
    [userId, timeZone],
  );
  const slot = firstFree(rows[0].used, EARNING_TESTS_PER_DAY);
  return slot === null ? null : { date: rows[0].day, slot };
}

/**
 * Insert a test finished now, inside a `transaction` holding the account's lock, marking whether it set a new best.
 * @param userId - The account
 * @param input - The test as sent
 * @param results - The server's results for it
 * @param catId - The cat worn, or `null` before the first cat
 * @param earning - The slot it earns in, or `null` when it earns nothing
 * @returns Whether it beat every earlier test of its combination, which the first in a combination doesn't, so it sets
 *   the best quietly
 */
async function insertTest(
  userId: number,
  input: TestInput,
  results: TypingResults,
  catId: string | null,
  earning: Earning | null,
): Promise<boolean> {
  const { rows } = await query<{ was_best: boolean }>(
    `INSERT INTO tests (user_id, client_id, mode, length, punctuation, numbers, word_list, cat_id, duration_ms,
                        correct_chars, incorrect_chars, extra_chars, missed_chars, wpm, raw_wpm, accuracy, consistency,
                        key_counts, earn_date, earn_slot, was_best)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20,
             COALESCE($14::numeric > (SELECT max(wpm) FROM tests
                                       WHERE user_id = $1 AND mode = $3::text AND length = $4::smallint
                                         AND punctuation = $5::boolean AND numbers = $6::boolean), false))
     RETURNING was_best`,
    [
      userId,
      input.clientId,
      input.mode,
      input.length,
      input.punctuation,
      input.numbers,
      input.wordList,
      catId,
      input.durationMs,
      input.correctChars,
      input.incorrectChars,
      input.extraChars,
      input.missedChars,
      results.wpm,
      results.raw,
      results.accuracy,
      round2(input.consistency),
      JSON.stringify(input.keyCounts),
      earning?.date ?? null,
      earning?.slot ?? null,
    ],
  );
  return rows[0].was_best;
}

/**
 * Save a test the account hasn't saved before, or refuse it as implausible, inside a `transaction` holding its lock.
 * @param userId - The account
 * @param input - The test as sent
 * @param user - The account's zone and worn cat, from `lockUser`
 * @returns The new result, or a refusal that saved nothing
 */
async function saveNew(userId: number, input: TestInput, user: LockedUser): Promise<TestResult> {
  const results = computeResults(input);
  const implausibility = findImplausibility(input, results);
  if (implausibility !== null) {
    console.warn(`Test refused for account ${userId}: ${implausibility}`);
    return REFUSED;
  }
  // It wears the account's coat and earns once there is one, which is from the first cat met on.
  const earning = user.wornCatId === null ? null : await freeEarning(userId, user.timeZone);
  const best = await insertTest(userId, input, results, user.wornCatId, earning);
  return { status: 'saved', ...results, earnSlot: earning?.slot ?? null, best };
}

/**
 * Count the earning slots left on the account's today.
 * @param userId - The account
 * @returns 0 to 5, on today in the account's zone
 */
export async function earnsLeftToday(userId: number): Promise<number> {
  const { rows } = await query<{ used: number }>(
    `SELECT count(*) AS used FROM tests
      WHERE user_id = $1 AND earn_date = (SELECT (now() AT TIME ZONE time_zone)::date FROM users WHERE id = $1)`,
    [userId],
  );
  return EARNING_TESTS_PER_DAY - rows[0].used;
}

/**
 * Save a test the moment it ends, on the server's clock, in one transaction holding the account's lock.
 * @param userId - The account
 * @param input - The test as sent
 * @returns Its result (saved, refused as implausible, or the first result under its id as a duplicate), then the
 *   balance and today's slots left, or a thrown public 401 when the account was deleted meanwhile
 */
export async function saveTest(userId: number, input: TestInput): Promise<SaveAnswer> {
  return transaction(async () => {
    const user = await lockUser(userId);
    // The id answers first, so a retry after a lost answer gets the answer it lost.
    const result = (await findSavedTest(userId, input.clientId)) ?? (await saveNew(userId, input, user));
    return { result, kibble: await countKibble(userId), earnsLeftToday: await earnsLeftToday(userId) };
  });
}
