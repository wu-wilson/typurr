import { query, sqlState } from './db';
import { SettingsPatchBodySchema } from '../schemas/settingsPatchBody';

import { HttpError } from '../lib/httpError';
import { canonicalZone } from '../lib/timeZone';

import { BOX_COST, KIBBLE_PER_TEST } from '../constants';

import type { GoogleProfile } from './google';

/** The settings a player can choose, so a stored key that names none never reaches the account or its file. */
const SETTING_KEYS = new Set(Object.keys(SettingsPatchBodySchema.shape.settings.shape));

/** The account's own fields, as the file shows them and `GET /api/me` does without the zone or `createdAt`. */
export interface Account {
  sub: string;
  name: string | null;
  email: string;
  timeZone: string;
  /** ISO 8601, UTC. */
  createdAt: string;
  /** Only the choices the player made. */
  settings: Record<string, unknown>;
  /** The cat whose look themes the site, or `null` before the first cat. */
  worn: string | null;
  /** The profile picture, or `null` when it's the worn cat. */
  profile: string | null;
}

/** The account row as a write that holds its lock sees it. */
export interface LockedUser {
  timeZone: string;
  /** The cat worn, or `null` before the first cat. */
  wornCatId: string | null;
}

/** SQLSTATE `invalid_parameter_value`, which `AT TIME ZONE` raises for a zone Postgres doesn't know. */
const UNKNOWN_ZONE = '22023';

/**
 * Whether Postgres refused an incoming zone.
 * @param err - The failure from storing it
 * @returns True for a data exception, such as 22023 for a name Postgres doesn't know, or the users table's shape check
 */
function isUnusableZone(err: unknown): boolean {
  const code = sqlState(err);
  if (code?.startsWith('22')) return true;
  return code === '23514' && typeof err === 'object' && err !== null && 'constraint' in err && err.constraint === 'users_time_zone_check';
}

/**
 * Find the account for a Google id, or create it, refreshing its email and name either way.
 * @param profile - What the verified ID token carried
 * @returns The account's id, the same row when two sign ins create the account at once
 */
export async function findOrCreateUser(profile: GoogleProfile): Promise<number> {
  const { rows } = await query<{ id: number }>(
    `INSERT INTO users (google_sub, email, name) VALUES ($1, $2, $3)
     ON CONFLICT (google_sub) DO UPDATE SET email = EXCLUDED.email, name = EXCLUDED.name
     RETURNING id`,
    [profile.sub, profile.email, profile.name],
  );
  return rows[0].id;
}

/**
 * Load an account's own fields, with only the settings a player can choose.
 * @param userId - The account
 * @returns The account, or a thrown public 401 when it was deleted meanwhile
 */
export async function loadAccount(userId: number): Promise<Account> {
  const { rows } = await query<{
    google_sub: string;
    name: string | null;
    email: string;
    time_zone: string;
    created_at: Date;
    settings: Record<string, unknown>;
    worn_cat_id: string | null;
    profile_cat_id: string | null;
  }>(
    `SELECT google_sub, name, email, time_zone, created_at, settings, worn_cat_id, profile_cat_id
       FROM users WHERE id = $1`,
    [userId],
  );
  if (rows.length === 0) throw new HttpError(401, 'Not signed in');
  const row = rows[0];
  return {
    sub: row.google_sub,
    name: row.name,
    email: row.email,
    timeZone: row.time_zone,
    createdAt: row.created_at.toISOString(),
    settings: Object.fromEntries(Object.entries(row.settings).filter(([key]) => SETTING_KEYS.has(key))),
    worn: row.worn_cat_id,
    profile: row.profile_cat_id,
  };
}

/**
 * Keep the browser's time zone as the account's, outside any transaction it could abort.
 * @param userId - The account
 * @param zone - The zone the browser reported, mapped to its current name first
 * @returns Resolves once the zone is kept, or ignored when it names no zone or Postgres can't use it, never rejecting
 *   for the zone itself
 */
export async function updateTimeZone(userId: number, zone: string): Promise<void> {
  // A Postgres upgrade can drop a zone the account stored, which its device may still report, so that one resets to UTC
  // and the account's day can still be found.
  try {
    await query('SELECT now() AT TIME ZONE time_zone FROM users WHERE id = $1', [userId]);
  } catch (err) {
    if (sqlState(err) !== UNKNOWN_ZONE) throw err;
    await query(`UPDATE users SET time_zone = 'UTC' WHERE id = $1`, [userId]);
  }
  const name = canonicalZone(zone);
  if (name === null) return;
  // `AT TIME ZONE` proves Postgres knows the zone, since the table's check only looks at its shape.
  try {
    await query(
      `UPDATE users SET time_zone = $2
        WHERE id = $1 AND time_zone <> $2 AND (now() AT TIME ZONE $2) IS NOT NULL`,
      [userId, name],
    );
  } catch (err) {
    if (!isUnusableZone(err)) throw err;
  }
}

/**
 * Lock the account row inside a `transaction`, so writes to its cats, seats, coat, picture or balance take turns.
 * @param userId - The account
 * @returns Its time zone and worn cat, or a thrown public 401 when the account was deleted meanwhile
 */
export async function lockUser(userId: number): Promise<LockedUser> {
  // NO KEY lets another device's foreign key check, such as a sign in inserting a session, go on meanwhile.
  const { rows } = await query<{ time_zone: string; worn_cat_id: string | null }>(
    'SELECT time_zone, worn_cat_id FROM users WHERE id = $1 FOR NO KEY UPDATE',
    [userId],
  );
  if (rows.length === 0) throw new HttpError(401, 'Not signed in');
  return { timeZone: rows[0].time_zone, wornCatId: rows[0].worn_cat_id };
}

/**
 * Count an account's balance from its rows: 20 for each test that earned, plus its claimed gifts, less 100 for each shop cat.
 * @param userId - The account, already locked or loaded in the caller's transaction or snapshot, so it's still there
 * @returns The balance in kibble, never below 0 since a box opens only when the balance covers it
 */
export async function countKibble(userId: number): Promise<number> {
  // Two index-only counts, the earning slots' partial index and the starter slot key, which holds a shop cat's NULL, and
  // a sum over the claims' key.
  const { rows } = await query<{ kibble: number }>(
    `SELECT $2 * (SELECT count(*) FROM tests WHERE user_id = $1 AND earn_date IS NOT NULL)
          + (SELECT coalesce(sum(g.amount), 0) FROM kibble_gift_claims c JOIN kibble_gifts g ON g.id = c.gift_id WHERE c.user_id = $1)
          - $3 * (SELECT count(*) FROM user_cats WHERE user_id = $1 AND starter_slot IS NULL) AS kibble`,
    [userId, KIBBLE_PER_TEST, BOX_COST],
  );
  return rows[0].kibble;
}
