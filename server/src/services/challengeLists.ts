import { IN_TIME, OPEN_REMATCH, PLAYER_COLUMNS, toPlayer } from './challenges';
import { query, snapshot } from './db';

import { shownName } from '../lib/shownName';

import { CHALLENGE_DAYS } from '../constants';

import type { Player, PlayerRow } from './challenges';

interface ListedChallenge extends Player {
  id: string;
}

interface ChallengeLists {
  yourTurn: ListedChallenge[];
  waiting: (ListedChallenge & { rematch: boolean; expiresAt: string })[];
  finished: (ListedChallenge & { wpm: { you: number; them: number } })[];
}

export interface ChallengeNews {
  id: string;
  kind: 'finished' | 'rematch';
  name: string | null;
}

export interface ChallengeRecord {
  sent: boolean;
  name: string | null;
  clientId: string | null;
  speeds: number[] | null;
  createdAt: string;
  answered: boolean;
}

interface ListedRow extends PlayerRow {
  id: string;
}

type NamedRow = Omit<PlayerRow, 'cat_id'>;

const LONGEST_LIST = 50;
const MOST_NEWS = 20;

const YOUR_TURN = `c.opponent_id = $1 AND ${OPEN_REMATCH} AND ${IN_TIME}`;

function toListed(row: ListedRow): ListedChallenge {
  return { id: row.id, ...toPlayer(row) };
}

export async function listChallenges(userId: number): Promise<ChallengeLists> {
  const params = [userId, LONGEST_LIST];
  return snapshot(async () => {
    const { rows: yourTurn } = await query<ListedRow>(
      `SELECT c.id, ${PLAYER_COLUMNS}
         FROM challenges c
         JOIN users u ON u.id = c.challenger_id
         JOIN tests t ON t.user_id = c.challenger_id AND t.client_id = c.challenger_test_id
        WHERE ${YOUR_TURN} ORDER BY c.created_at DESC LIMIT $2`,
      params,
    );
    const { rows: waiting } = await query<ListedRow & { rematch: boolean; expires_at: Date }>(
      `SELECT c.id, ${OPEN_REMATCH} AS rematch, c.created_at + interval '${CHALLENGE_DAYS} days' AS expires_at,
              u.challenge_name, u.name AS google_name, u.worn_cat_id AS cat_id
         FROM challenges c
         LEFT JOIN users u ON u.id = c.opponent_id
        WHERE c.challenger_id = $1 AND c.answered_at IS NULL AND ${IN_TIME} ORDER BY c.created_at DESC LIMIT $2`,
      params,
    );
    const { rows: finished } = await query<ListedRow & { your_wpm: number; their_wpm: number }>(
      `SELECT c.id, ${PLAYER_COLUMNS}, round(yours.wpm) AS your_wpm, round(t.wpm) AS their_wpm
         FROM ((SELECT id, answered_at, challenger_test_id AS your_test_id, opponent_id AS their_id, opponent_test_id AS their_test_id
                  FROM challenges WHERE challenger_id = $1 AND answered_at IS NOT NULL ORDER BY answered_at DESC LIMIT $2)
               UNION ALL
               (SELECT id, answered_at, opponent_test_id, challenger_id, challenger_test_id
                  FROM challenges WHERE opponent_id = $1 AND answered_at IS NOT NULL ORDER BY answered_at DESC LIMIT $2)
               ORDER BY answered_at DESC LIMIT $2) c
         JOIN users u ON u.id = c.their_id
         JOIN tests t ON t.user_id = c.their_id AND t.client_id = c.their_test_id
         JOIN tests yours ON yours.user_id = $1 AND yours.client_id = c.your_test_id
        ORDER BY c.answered_at DESC`,
      params,
    );
    return {
      yourTurn: yourTurn.map(toListed),
      waiting: waiting.map((row) => ({ ...toListed(row), rematch: row.rematch, expiresAt: row.expires_at.toISOString() })),
      finished: finished.map((row) => ({ ...toListed(row), wpm: { you: row.your_wpm, them: row.their_wpm } })),
    };
  });
}

export async function loadChallengeNews(userId: number): Promise<{ challengeNews: ChallengeNews[]; challengeTurns: number }> {
  const { rows } = await query<NamedRow & { id: string; kind: ChallengeNews['kind']; seen: boolean }>(
    `SELECT c.id, c.kind, c.seen, u.challenge_name, u.name AS google_name
       FROM ((SELECT id, 'finished' AS kind, seen, answered_at AS happened_at, opponent_id AS their_id
                FROM challenges WHERE challenger_id = $1 AND answered_at IS NOT NULL AND NOT seen ORDER BY answered_at DESC LIMIT $2)
             UNION ALL
             (SELECT c.id, 'rematch', c.seen, c.created_at, c.challenger_id
                FROM challenges c WHERE ${YOUR_TURN} ORDER BY c.created_at DESC LIMIT $3)) c
       JOIN users u ON u.id = c.their_id
      ORDER BY c.happened_at`,
    [userId, MOST_NEWS, LONGEST_LIST],
  );
  return {
    challengeNews: rows
      .filter((row) => !row.seen)
      .slice(-MOST_NEWS)
      .map((row) => ({ id: row.id, kind: row.kind, name: shownName(row.challenge_name, row.google_name) })),
    challengeTurns: rows.filter((row) => row.kind === 'rematch').length,
  };
}

export async function loadChallengeRecords(userId: number): Promise<ChallengeRecord[]> {
  const { rows } = await query<
    NamedRow & { sent: boolean; client_id: string | null; speeds: number[] | null; created_at: Date; answered: boolean }
  >(
    `SELECT c.sent, u.challenge_name, u.name AS google_name, c.client_id, c.speeds, c.created_at, c.answered
       FROM (SELECT id, true AS sent, opponent_id AS their_id, challenger_test_id AS client_id, challenger_speeds AS speeds, created_at,
                    answered_at IS NOT NULL AS answered
               FROM challenges WHERE challenger_id = $1
             UNION ALL
             SELECT id, false, challenger_id, opponent_test_id, opponent_speeds, created_at, answered_at IS NOT NULL
               FROM challenges WHERE opponent_id = $1) c
       LEFT JOIN users u ON u.id = c.their_id
      ORDER BY c.created_at, c.id`,
    [userId],
  );
  return rows.map((row) => ({
    sent: row.sent,
    name: shownName(row.challenge_name, row.google_name),
    clientId: row.client_id,
    speeds: row.speeds,
    createdAt: row.created_at.toISOString(),
    answered: row.answered,
  }));
}
