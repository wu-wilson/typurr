import { createHash, randomBytes } from 'node:crypto';

import { FOREIGN_KEY_VIOLATION, query, sqlState } from './db';
import { config } from '../config';

import { HttpError } from '../lib/httpError';

interface FoundSession {
  userId: number;
  sub: string;
  matches: boolean;
  slid: boolean;
}

function hashToken(token: string): Buffer {
  return createHash('sha256').update(token).digest();
}

export async function createSession(userId: number): Promise<string> {
  const token = randomBytes(32).toString('base64url');
  try {
    await query(
      `INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + make_interval(days => $3))`,
      [hashToken(token), userId, config.sessionDays],
    );
  } catch (err) {
    if (sqlState(err) === FOREIGN_KEY_VIOLATION) throw new HttpError(401, 'Not signed in');
    throw err;
  }
  return token;
}

export async function findSession(token: string, sub: string | undefined): Promise<FoundSession | null> {
  const { rows } = await query<FoundSession>(
    `WITH live AS (
       SELECT s.token_hash, s.user_id, s.expires_at, u.google_sub AS sub, $3::text IS NULL OR u.google_sub = $3 AS matches
         FROM sessions s JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = $1 AND s.expires_at > now()
     ),
     slid AS (
       UPDATE sessions s SET expires_at = now() + make_interval(days => $2)
         FROM live
        WHERE s.token_hash = live.token_hash AND live.matches AND live.expires_at < now() + make_interval(days => $2 - 1)
       RETURNING s.token_hash
     )
     SELECT user_id AS "userId", sub, matches, EXISTS (SELECT 1 FROM slid) AS slid FROM live`,
    [hashToken(token), config.sessionDays, sub],
  );
  return rows[0] ?? null;
}

export async function endSession(token: string): Promise<void> {
  await query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(token)]);
}
