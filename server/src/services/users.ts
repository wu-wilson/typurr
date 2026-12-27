import { query, sqlState } from './db';
import { SettingsPatchBodySchema } from '../schemas/settingsPatchBody';

import { HttpError } from '../lib/httpError';
import { canonicalZone } from '../lib/timeZone';

import { BOX_COST, KIBBLE_PER_TEST } from '../constants';

import type { GoogleProfile } from './google';

const SETTING_KEYS = new Set(Object.keys(SettingsPatchBodySchema.shape.settings.shape));

export interface Account {
  sub: string;
  name: string | null;
  email: string;
  timeZone: string;
  createdAt: string;
  settings: Record<string, unknown>;
  worn: string | null;
  profile: string | null;
}

export interface LockedUser {
  timeZone: string;
  wornCatId: string | null;
}

const UNKNOWN_ZONE = '22023';
const DATA_EXCEPTION_CLASS = '22';
const CHECK_VIOLATION = '23514';
const RAISES_IF_ZONE_UNKNOWN = '(now() AT TIME ZONE $2) IS NOT NULL';

function isUnusableZone(err: unknown): boolean {
  const code = sqlState(err);
  if (code?.startsWith(DATA_EXCEPTION_CLASS)) return true;
  return code === CHECK_VIOLATION && typeof err === 'object' && err !== null && 'constraint' in err && err.constraint === 'users_time_zone_check';
}

export async function findOrCreateUser(profile: GoogleProfile): Promise<number> {
  const { rows } = await query<{ id: number }>(
    `INSERT INTO users (google_sub, email, name) VALUES ($1, $2, $3)
     ON CONFLICT (google_sub) DO UPDATE SET email = EXCLUDED.email, name = EXCLUDED.name
     RETURNING id`,
    [profile.sub, profile.email, profile.name],
  );
  return rows[0].id;
}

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

async function resetZonePostgresDropped(userId: number): Promise<void> {
  try {
    await query('SELECT now() AT TIME ZONE time_zone FROM users WHERE id = $1', [userId]);
  } catch (err) {
    if (sqlState(err) !== UNKNOWN_ZONE) throw err;
    await query(`UPDATE users SET time_zone = 'UTC' WHERE id = $1`, [userId]);
  }
}

export async function updateTimeZone(userId: number, zone: string): Promise<void> {
  await resetZonePostgresDropped(userId);
  const name = canonicalZone(zone);
  if (name === null) return;
  try {
    await query(
      `UPDATE users SET time_zone = $2
        WHERE id = $1 AND time_zone <> $2 AND ${RAISES_IF_ZONE_UNKNOWN}`,
      [userId, name],
    );
  } catch (err) {
    if (!isUnusableZone(err)) throw err;
  }
}

export async function lockUser(userId: number): Promise<LockedUser> {
  const { rows } = await query<{ time_zone: string; worn_cat_id: string | null }>(
    'SELECT time_zone, worn_cat_id FROM users WHERE id = $1 FOR NO KEY UPDATE',
    [userId],
  );
  if (rows.length === 0) throw new HttpError(401, 'Not signed in');
  return { timeZone: rows[0].time_zone, wornCatId: rows[0].worn_cat_id };
}

export async function countKibble(userId: number): Promise<number> {
  const { rows } = await query<{ kibble: number }>(
    `SELECT $2 * (SELECT count(*) FROM tests WHERE user_id = $1 AND earn_date IS NOT NULL)
          + (SELECT coalesce(sum(g.amount), 0) FROM kibble_gift_claims c JOIN kibble_gifts g ON g.id = c.gift_id WHERE c.user_id = $1)
          - $3 * (SELECT count(*) FROM user_cats WHERE user_id = $1 AND starter_slot IS NULL) AS kibble`,
    [userId, KIBBLE_PER_TEST, BOX_COST],
  );
  return rows[0].kibble;
}
