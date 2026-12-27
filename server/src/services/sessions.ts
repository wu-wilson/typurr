import { createHash, randomBytes } from 'node:crypto';

import { FOREIGN_KEY_VIOLATION, query, sqlState } from './db';
import { config } from '../config';

import { HttpError } from '../lib/httpError';

interface FoundSession {
  userId: number;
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

export async function findSession(token: string): Promise<FoundSession | null> {
  const { rows } = await query<{ user_id: number; slid: boolean }>(
    `WITH live AS (
       SELECT token_hash, user_id, expires_at FROM sessions WHERE token_hash = $1 AND expires_at > now()
     ),
     slid AS (
       UPDATE sessions s SET expires_at = now() + make_interval(days => $2)
         FROM live
        WHERE s.token_hash = live.token_hash AND live.expires_at < now() + make_interval(days => $2 - 1)
       RETURNING s.token_hash
     )
     SELECT user_id, EXISTS (SELECT 1 FROM slid) AS slid FROM live`,
    [hashToken(token), config.sessionDays],
  );
  if (rows.length === 0) return null;
  return { userId: rows[0].user_id, slid: rows[0].slid };
}

export async function endSession(token: string): Promise<void> {
  await query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(token)]);
}
