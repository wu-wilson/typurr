import { query, transaction } from './db';
import { lockUser } from './users';

import { makeChallengeId } from '../lib/challengeId';
import { speedsFit, wordsFit } from '../lib/challengeInput';
import { HttpError } from '../lib/httpError';
import { shownName } from '../lib/shownName';

import { CHALLENGE_DAYS } from '../constants';

import type { TestKind } from '../lib/challengeInput';
import type { ChallengeInput } from '../schemas/challengeBody';

interface Side {
  name: string | null;
  catId: string | null;
  wpm: number;
  accuracy: number;
  speeds: number[];
}

type Challenge =
  | { status: 'open'; id: string; kind: TestKind; words: string[]; rematch: boolean; them: Side }
  | { status: 'waiting'; id: string }
  | { status: 'taken' | 'expired'; id: string; name: string | null };

type LinkOutcome = { status: 'made'; id: string } | { status: 'noTest' } | { status: 'refused' };

const IN_TIME = `c.created_at > now() - interval '${CHALLENGE_DAYS} days'`;

export async function makeLink(userId: number, { clientId, words, speeds }: ChallengeInput): Promise<LinkOutcome> {
  return transaction(async () => {
    await lockUser(userId);
    const { rows } = await query<TestKind & { duration_ms: number; open_link: string | null }>(
      `SELECT t.mode, t.length, t.punctuation, t.numbers, t.duration_ms,
              (SELECT c.id FROM challenges c
                WHERE c.challenger_id = t.user_id AND c.challenger_test = t.client_id AND NOT c.rematch
                  AND c.answered_at IS NULL AND ${IN_TIME}) AS open_link
         FROM tests t WHERE t.user_id = $1 AND t.client_id = $2`,
      [userId, clientId],
    );
    const test = rows.at(0);
    if (!test) return { status: 'noTest' };
    if (!wordsFit(words, test) || !speedsFit(speeds, test.duration_ms)) {
      console.warn(`Challenge refused for account ${userId}: its words or speeds don't fit the test`);
      return { status: 'refused' };
    }
    if (test.open_link !== null) return { status: 'made', id: test.open_link };

    const id = makeChallengeId();
    await query(
      'INSERT INTO challenges (id, challenger_id, challenger_test, challenger_speeds, words) VALUES ($1, $2, $3, $4, $5)',
      [id, userId, clientId, speeds, words],
    );
    return { status: 'made', id };
  });
}

export async function getChallenge(viewerId: number | null, id: string): Promise<Challenge | null> {
  const { rows } = await query<
    TestKind & {
      challenger_id: number;
      challenge_name: string | null;
      google_name: string | null;
      cat_id: string | null;
      wpm: number;
      accuracy: number;
      challenger_speeds: number[];
      words: string[];
      rematch: boolean;
      answered: boolean;
      in_time: boolean;
    }
  >(
    `SELECT c.challenger_id, u.challenge_name, u.name AS google_name, COALESCE(t.cat_id, u.worn_cat_id) AS cat_id,
            t.mode, t.length, t.punctuation, t.numbers, t.wpm, t.accuracy, c.challenger_speeds, c.words, c.rematch,
            c.answered_at IS NOT NULL AS answered, ${IN_TIME} AS in_time
       FROM challenges c
       JOIN users u ON u.id = c.challenger_id
       JOIN tests t ON t.user_id = c.challenger_id AND t.client_id = c.challenger_test
      WHERE c.id = $2 AND (NOT c.rematch OR $1::integer IS NULL OR $1 IN (c.challenger_id, c.opponent_id))`,
    [viewerId, id],
  );
  const row = rows.at(0);
  if (!row) return null;
  if (row.rematch && viewerId === null) throw new HttpError(401, 'Not signed in');

  const name = shownName(row.challenge_name, row.google_name);
  if (row.answered) return { status: 'taken', id, name };
  if (!row.in_time) return { status: 'expired', id, name };
  if (viewerId === row.challenger_id) return { status: 'waiting', id };
  return {
    status: 'open',
    id,
    kind: { mode: row.mode, length: row.length, punctuation: row.punctuation, numbers: row.numbers },
    words: row.words,
    rematch: row.rematch,
    them: { name, catId: row.cat_id, wpm: row.wpm, accuracy: row.accuracy, speeds: row.challenger_speeds },
  };
}
