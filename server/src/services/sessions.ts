import { createHash, randomBytes } from 'node:crypto';

import { FOREIGN_KEY_VIOLATION, query, sqlState } from './db';
import { config } from '../config';

import { HttpError } from '../lib/httpError';

/** A live session, as the request's cookie names it. */
interface FoundSession {
  userId: number;
  /** Whether this request pushed `expires_at` out, so the cookie goes again with a fresh `Max-Age`. */
  slid: boolean;
}

/**
 * Hash a session token into the only form the database stores, so a copy of it can't sign anyone in.
 * @param token - The cookie's value
 * @returns Its SHA-256
 */
function hashToken(token: string): Buffer {
  return createHash('sha256').update(token).digest();
}

/**
 * Issue a new session for an account.
 * @param userId - The account signing in
 * @returns The random 32 byte token, base64url encoded, which only the browser keeps, or a thrown public 401 when the
 *   account was deleted meanwhile
 */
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

/**
 * Find the live session a token names, sliding its expiry once a day.
 * @param token - The cookie's value
 * @returns The session, or `null` when the token names none or it has expired
 */
export async function findSession(token: string): Promise<FoundSession | null> {
  // A session slides when less than `SESSION_DAYS - 1` days are left, which is a day after it last slid.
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

/**
 * End the session a token names, whether or not it's still live.
 * @param token - The cookie's value
 * @returns Resolves once no session has that token
 */
export async function endSession(token: string): Promise<void> {
  await query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(token)]);
}
