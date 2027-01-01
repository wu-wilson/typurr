import { settleChallenge } from './challenges';
import { query, transaction } from './db';
import { countKibble, LOCAL_DAY, lockUser } from './users';

import { firstFree } from '../lib/firstFree';
import { computeResults, findImplausibility, round2 } from '../lib/typing';

import { EARNING_TESTS_PER_DAY } from '../constants';

import type { SettledChallenge } from './challenges';
import type { LockedUser } from './users';
import type { TypingResults } from '../lib/typing';
import type { AnswerInput, RematchInput } from '../schemas/testBody';
import type { TestInput } from '../schemas/testInput';

interface TestResult extends TypingResults {
  status: 'saved' | 'refused' | 'duplicate';
  earnSlot: number | null;
  best: boolean;
}

interface SaveAnswer {
  result: TestResult;
  kibble: number;
  earnsLeftToday: number;
  challenge: SettledChallenge | null;
}

const REFUSED: TestResult = { status: 'refused', wpm: 0, raw: 0, accuracy: 0, earnSlot: null, best: false };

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

async function slotsUsedToday(userId: number): Promise<number[]> {
  const { rows } = await query<{ earn_slot: number }>(
    `SELECT earn_slot FROM tests
      WHERE user_id = $1 AND earn_date = (SELECT ${LOCAL_DAY} FROM users WHERE id = $1)`,
    [userId],
  );
  return rows.map((row) => row.earn_slot);
}

async function insertTest(
  userId: number,
  input: TestInput,
  results: TypingResults,
  catId: string | null,
  earnSlot: number | null,
): Promise<boolean> {
  const { rows } = await query<{ was_best: boolean }>(
    `INSERT INTO tests (user_id, client_id, mode, length, punctuation, numbers, word_list, cat_id, duration_ms,
                        correct_chars, incorrect_chars, extra_chars, missed_chars, wpm, raw_wpm, accuracy, consistency,
                        key_counts, earn_slot, earn_date, was_best)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19,
             CASE WHEN $19::smallint IS NOT NULL THEN (SELECT ${LOCAL_DAY} FROM users WHERE id = $1) END,
             COALESCE($14 > (SELECT max(wpm) FROM tests
                              WHERE user_id = $1 AND mode = $3 AND length = $4 AND punctuation = $5 AND numbers = $6), false))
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
      earnSlot,
    ],
  );
  return rows[0].was_best;
}

async function saveNew(userId: number, input: TestInput, user: LockedUser): Promise<TestResult> {
  const results = computeResults(input);
  const implausibility = findImplausibility(input, results);
  if (implausibility !== null) {
    console.warn(`Test refused for account ${userId}: ${implausibility}`);
    return REFUSED;
  }
  const earnSlot = user.wornCatId === null ? null : firstFree(await slotsUsedToday(userId), EARNING_TESTS_PER_DAY);
  const best = await insertTest(userId, input, results, user.wornCatId, earnSlot);
  return { status: 'saved', ...results, earnSlot, best };
}

export async function earnsLeftToday(userId: number): Promise<number> {
  return EARNING_TESTS_PER_DAY - (await slotsUsedToday(userId)).length;
}

export async function saveTest(
  userId: number,
  input: TestInput,
  challenge?: AnswerInput | RematchInput,
): Promise<SaveAnswer> {
  return transaction(async () => {
    const user = await lockUser(userId);
    const result = (await findSavedTest(userId, input.clientId)) ?? (await saveNew(userId, input, user));
    return {
      result,
      kibble: await countKibble(userId),
      earnsLeftToday: await earnsLeftToday(userId),
      challenge:
        challenge === undefined || result.status === 'refused'
          ? null
          : await settleChallenge(userId, input.clientId, challenge, result.status === 'duplicate'),
    };
  });
}
