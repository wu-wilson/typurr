import { FOREIGN_KEY_VIOLATION, query, sqlState } from './db';

import { makeChallengeId } from '../lib/challengeId';
import { speedsFit, wordsFit } from '../lib/challengeInput';
import { HttpError } from '../lib/httpError';
import { shownName } from '../lib/shownName';

import { CHALLENGE_DAYS } from '../constants';

import type { TestKind } from '../lib/challengeInput';
import type { ChallengeInput } from '../schemas/challengeBody';
import type { AnswerInput, RematchInput } from '../schemas/testBody';

export interface Player {
  name: string | null;
  catId: string | null;
}

interface Side extends Player {
  wpm: number;
  accuracy: number;
  speeds: number[];
}

interface Standing {
  wins: { you: number; them: number } | null;
  rematch: { id: string; turn: 'you' | 'them' } | null;
}

type Challenge =
  | { status: 'open'; id: string; kind: TestKind; words: string[]; rematch: boolean; them: Side }
  | { status: 'waiting'; id: string }
  | ({ status: 'done'; id: string; kind: TestKind; you: Side; them: Side; unseen: boolean } & Standing)
  | ({ status: 'taken' | 'expired'; id: string } & Player);

export type SettledChallenge = Challenge | { status: 'own'; id: string };

export interface PlayerRow {
  challenge_name: string | null;
  google_name: string | null;
  cat_id: string | null;
}

interface SideRow extends PlayerRow, TestKind {
  player_id: number;
  wpm: number;
  accuracy: number;
  speeds: number[];
  challenger_id: number;
  words: string[];
  rematch: boolean;
  in_time: boolean;
  seen: boolean;
}

interface Sides {
  challenger: SideRow;
  opponent: SideRow | undefined;
}

type LinkOutcome = { status: 'made'; id: string } | { status: 'noTest' } | { status: 'refused' };

export const IN_TIME = `c.created_at > now() - interval '${CHALLENGE_DAYS} days'`;
export const OPEN_REMATCH = 'c.opponent_id IS NOT NULL AND c.answered_at IS NULL';
export const PLAYER_COLUMNS = 'u.challenge_name, u.name AS google_name, COALESCE(t.cat_id, u.worn_cat_id) AS cat_id';
const BETWEEN_THE_TWO = '(c.challenger_id, c.opponent_id) IN (($1::integer, $2::integer), ($2, $1))';
const OF_THE_SAME_KIND = `challenges c
  JOIN tests first ON first.user_id = c.challenger_id AND first.client_id = c.challenger_test_id
  JOIN tests mine ON mine.user_id = $1 AND mine.client_id = $2
   AND (mine.mode, mine.length, mine.punctuation, mine.numbers) = (first.mode, first.length, first.punctuation, first.numbers)`;

export async function makeLink(userId: number, { clientId, words, speeds }: ChallengeInput): Promise<LinkOutcome> {
  const { rows: tests } = await query<TestKind & { duration_ms: number }>(
    'SELECT mode, length, punctuation, numbers, duration_ms FROM tests WHERE user_id = $1 AND client_id = $2',
    [userId, clientId],
  );
  const test = tests.at(0);
  if (!test) return { status: 'noTest' };
  if (!wordsFit(words, test) || !speedsFit(speeds, test.duration_ms)) {
    console.warn(`Challenge refused for account ${userId}: its words or speeds don't fit the test`);
    return { status: 'refused' };
  }
  try {
    const { rows: links } = await query<{ id: string }>(
      `INSERT INTO challenges (id, challenger_id, challenger_test_id, challenger_speeds, words) VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (challenger_id, challenger_test_id) WHERE opponent_id IS NULL DO UPDATE SET created_at = now()
       RETURNING id`,
      [makeChallengeId(), userId, clientId, speeds, words],
    );
    return { status: 'made', id: links[0].id };
  } catch (err) {
    if (sqlState(err) === FOREIGN_KEY_VIOLATION) throw new HttpError(401, 'Not signed in');
    throw err;
  }
}

async function loadSides(viewerId: number | null, id: string): Promise<Sides | null> {
  const { rows } = await query<SideRow>(
    `SELECT side.player_id, ${PLAYER_COLUMNS}, round(t.wpm) AS wpm, t.accuracy, side.speeds,
            t.mode, t.length, t.punctuation, t.numbers,
            c.challenger_id, c.words, ${OPEN_REMATCH} AS rematch, ${IN_TIME} AS in_time, c.seen
       FROM challenges c
      CROSS JOIN LATERAL (VALUES (c.challenger_id, c.challenger_test_id, c.challenger_speeds),
                                 (c.opponent_id, c.opponent_test_id, c.opponent_speeds)) AS side (player_id, test_id, speeds)
       JOIN users u ON u.id = side.player_id
       JOIN tests t ON t.user_id = side.player_id AND t.client_id = side.test_id
      WHERE c.id = $2 AND (NOT (${OPEN_REMATCH}) OR $1::integer IS NULL OR $1 IN (c.challenger_id, c.opponent_id))`,
    [viewerId, id],
  );
  const challenger = rows.find((row) => row.player_id === row.challenger_id);
  if (!challenger) return null;
  return { challenger, opponent: rows.find((row) => row.player_id !== row.challenger_id) };
}

async function loadStanding(youId: number, themId: number, id: string): Promise<Standing> {
  const { rows } = await query<{
    played: number;
    you: number;
    them: number;
    rematch_id: string | null;
    your_turn: boolean | null;
  }>(
    `SELECT score.played, score.you, score.them, rematch.id AS rematch_id, rematch.opponent_id = $1 AS your_turn
       FROM (SELECT count(*) AS played, count(*) FILTER (WHERE winner = $1) AS you, count(*) FILTER (WHERE winner = $2) AS them
               FROM (SELECT CASE WHEN round(sent.wpm) > round(answer.wpm) THEN c.challenger_id
                                 WHEN round(sent.wpm) < round(answer.wpm) THEN c.opponent_id END AS winner
                       FROM challenges c
                       JOIN tests sent ON sent.user_id = c.challenger_id AND sent.client_id = c.challenger_test_id
                       JOIN tests answer ON answer.user_id = c.opponent_id AND answer.client_id = c.opponent_test_id
                      WHERE ${BETWEEN_THE_TWO}
                        AND c.answered_at <= (SELECT answered_at FROM challenges WHERE id = $3)) AS results) AS score
       LEFT JOIN (SELECT c.id, c.opponent_id FROM challenges c
                   WHERE ${BETWEEN_THE_TWO} AND ${OPEN_REMATCH} AND ${IN_TIME}) AS rematch ON true`,
    [youId, themId, id],
  );
  const { played, you, them, rematch_id, your_turn } = rows[0];
  return {
    wins: played > 1 ? { you, them } : null,
    rematch: rematch_id === null ? null : { id: rematch_id, turn: your_turn ? 'you' : 'them' },
  };
}

function toKind({ mode, length, punctuation, numbers }: SideRow): TestKind {
  return { mode, length, punctuation, numbers };
}

export function toPlayer(row: PlayerRow): Player {
  return { name: shownName(row.challenge_name, row.google_name), catId: row.cat_id };
}

function toSide(row: SideRow): Side {
  return { ...toPlayer(row), wpm: row.wpm, accuracy: row.accuracy, speeds: row.speeds };
}

function toOpen(id: string, challenger: SideRow): Challenge {
  const { words, rematch } = challenger;
  return { status: 'open', id, kind: toKind(challenger), words, rematch, them: toSide(challenger) };
}

export async function getChallenge(viewerId: number | null, id: string): Promise<Challenge | null> {
  const sides = await loadSides(viewerId, id);
  if (!sides) return null;
  const { challenger, opponent } = sides;
  if (challenger.rematch && viewerId === null) throw new HttpError(401, 'Not signed in');

  const sent = viewerId === challenger.player_id;
  if (opponent && (sent || viewerId === opponent.player_id)) {
    const [you, them] = sent ? [challenger, opponent] : [opponent, challenger];
    const standing = await loadStanding(you.player_id, them.player_id, id);
    return { status: 'done', id, kind: toKind(challenger), you: toSide(you), them: toSide(them), unseen: sent && !challenger.seen, ...standing };
  }
  if (opponent) return { status: 'taken', id, ...toPlayer(challenger) };
  if (!challenger.in_time) return { status: 'expired', id, ...toPlayer(challenger) };
  return sent ? { status: 'waiting', id } : toOpen(id, challenger);
}

async function answerChallenge(
  userId: number,
  clientId: string,
  { id, speeds }: AnswerInput,
  retry: boolean,
): Promise<SettledChallenge | null> {
  const { rows } = await query<{ own: boolean }>(
    `SELECT c.challenger_id = $1 AS own FROM ${OF_THE_SAME_KIND}
      WHERE c.id = $3 AND (NOT (${OPEN_REMATCH}) OR $1 IN (c.challenger_id, c.opponent_id))`,
    [userId, clientId, id],
  );
  const asked = rows.at(0);
  if (!asked) {
    console.warn(`Answer ignored for account ${userId}: no challenge of that kind for it to answer`);
    return null;
  }
  if (asked.own) return { status: 'own', id };
  if (!retry) {
    await query(
      `UPDATE challenges c SET opponent_id = $1, opponent_test_id = $2, opponent_speeds = $4, seen = false, answered_at = now()
        WHERE c.id = $3 AND c.answered_at IS NULL AND ${IN_TIME}`,
      [userId, clientId, id, speeds],
    );
  }
  const challenge = await getChallenge(userId, id);
  if (challenge?.status !== 'open') return challenge;
  const { name, catId } = challenge.them;
  return { status: 'expired', id, name, catId };
}

async function sendRematch(
  userId: number,
  clientId: string,
  { rematchOf, words, speeds }: RematchInput,
  retry: boolean,
): Promise<Challenge | null> {
  const { rows: players } = await query<{ id: number }>(
    `SELECT them.id FROM ${OF_THE_SAME_KIND}
       JOIN users them ON them.id = CASE WHEN c.challenger_id = $1 THEN c.opponent_id ELSE c.challenger_id END
      WHERE c.id = $3 AND c.answered_at IS NOT NULL AND $1 IN (c.challenger_id, c.opponent_id)
        FOR KEY SHARE OF them`,
    [userId, clientId, rematchOf],
  );
  const them = players.at(0);
  if (!them) {
    console.warn(`Rematch ignored for account ${userId}: no finished challenge of that kind for it to follow`);
    return null;
  }
  if (!retry) {
    await query(
      `INSERT INTO challenges AS c (id, challenger_id, challenger_test_id, challenger_speeds, words, opponent_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (LEAST(challenger_id, opponent_id), GREATEST(challenger_id, opponent_id))
             WHERE opponent_id IS NOT NULL AND answered_at IS NULL
       DO UPDATE SET (id, challenger_id, challenger_test_id, challenger_speeds, words, opponent_id, seen, created_at)
                   = (EXCLUDED.id, EXCLUDED.challenger_id, EXCLUDED.challenger_test_id, EXCLUDED.challenger_speeds,
                      EXCLUDED.words, EXCLUDED.opponent_id, EXCLUDED.seen, EXCLUDED.created_at)
        WHERE NOT (${IN_TIME})`,
      [makeChallengeId(), userId, clientId, speeds, words, them.id],
    );
  }
  const { rows: rematches } = await query<{ id: string; sent: boolean }>(
    `SELECT c.id, c.challenger_id = $1 AS sent
       FROM challenges c
       JOIN tests first ON first.user_id = c.challenger_id AND first.client_id = c.challenger_test_id
                       AND first.finished_at = c.created_at
       JOIN tests mine ON mine.user_id = $1 AND mine.client_id = $3
      WHERE ${BETWEEN_THE_TWO} AND (c.answered_at IS NULL OR c.answered_at > mine.finished_at)
        AND c.created_at < mine.finished_at + interval '1 minute'
      ORDER BY c.challenger_test_id = $3 DESC, c.created_at LIMIT 1`,
    [userId, them.id, clientId],
  );
  const rematch = rematches.at(0);
  if (!rematch) return null;
  if (rematch.sent) return { status: 'waiting', id: rematch.id };
  const sides = await loadSides(userId, rematch.id);
  return sides && toOpen(rematch.id, { ...sides.challenger, rematch: true });
}

export async function settleChallenge(
  userId: number,
  clientId: string,
  challenge: AnswerInput | RematchInput,
  retry: boolean,
): Promise<SettledChallenge | null> {
  return 'id' in challenge
    ? answerChallenge(userId, clientId, challenge, retry)
    : sendRematch(userId, clientId, challenge, retry);
}

export async function markSeen(userId: number, id: string): Promise<boolean> {
  const { rowCount } = await query(
    `UPDATE challenges SET seen = true
      WHERE id = $2 AND $1 = CASE WHEN answered_at IS NULL THEN opponent_id ELSE challenger_id END`,
    [userId, id],
  );
  return rowCount === 1;
}
