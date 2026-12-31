import { query, transaction } from './db';
import { lockUser } from './users';

import { makeChallengeId } from '../lib/challengeId';
import { speedsFit, wordsFit } from '../lib/challengeInput';

import { CHALLENGE_DAYS } from '../constants';

import type { TestKind } from '../lib/challengeInput';
import type { ChallengeInput } from '../schemas/challengeBody';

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
