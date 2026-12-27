import { FOREIGN_KEY_VIOLATION, query, sqlState, transaction } from './db';
import { lockUser } from './users';

import { HttpError } from '../lib/httpError';

export interface OwnedCat {
  id: string;
  metAt: string;
  starterSlot: number | null;
  out: number | null;
}

export interface OwnedCatRow {
  cat_id: string;
  met_at: Date;
  starter_slot: number | null;
  out_slot: number | null;
}

interface CatPage {
  testsTogether: number;
  bestTogether: number | null;
}

export type CatChoice = 'worn' | 'profile';

export const OWNED_CAT_COLUMNS = 'cat_id, met_at, starter_slot, out_slot';

const CHOOSE_SQL: Record<CatChoice, string> = {
  worn: 'UPDATE users SET worn_cat_id = $2 WHERE id = $1',
  profile: 'UPDATE users SET profile_cat_id = $2 WHERE id = $1',
};

export function toOwnedCat(row: OwnedCatRow): OwnedCat {
  return {
    id: row.cat_id,
    metAt: row.met_at.toISOString(),
    starterSlot: row.starter_slot,
    out: row.out_slot,
  };
}

export async function loadOwnedCats(userId: number): Promise<OwnedCatRow[]> {
  const { rows } = await query<OwnedCatRow>(
    `SELECT ${OWNED_CAT_COLUMNS} FROM user_cats WHERE user_id = $1 ORDER BY met_at, cat_id`,
    [userId],
  );
  return rows;
}

export async function getCatPage(userId: number, catId: string): Promise<CatPage | null> {
  const { rows } = await query<{ met: boolean; tests: number; best: number | null }>(
    `SELECT EXISTS (SELECT 1 FROM user_cats WHERE user_id = $1 AND cat_id = $2) AS met, together.tests, together.best
       FROM users
      CROSS JOIN (SELECT count(*) AS tests, max(wpm) AS best FROM tests WHERE user_id = $1 AND cat_id = $2) together
      WHERE users.id = $1`,
    [userId, catId],
  );
  if (rows.length === 0) throw new HttpError(401, 'Not signed in');
  const { met, tests, best } = rows[0];
  return met ? { testsTogether: tests, bestTogether: best } : null;
}

export async function chooseCat(userId: number, catId: string, choice: CatChoice): Promise<boolean> {
  let changed: number | null;
  try {
    ({ rowCount: changed } = await query(CHOOSE_SQL[choice], [userId, catId]));
  } catch (err) {
    if (sqlState(err) === FOREIGN_KEY_VIOLATION) return false;
    throw err;
  }
  if (changed === 0) throw new HttpError(401, 'Not signed in');
  return true;
}

export async function seatCats(userId: number, catIds: string[]): Promise<boolean> {
  return transaction(async () => {
    await lockUser(userId);
    const owned = await query<{ count: number }>(
      'SELECT count(*) AS count FROM user_cats WHERE user_id = $1 AND cat_id = ANY($2::text[])',
      [userId, catIds],
    );
    if (owned.rows[0].count !== catIds.length) return false;
    await query('UPDATE user_cats SET out_slot = NULL WHERE user_id = $1 AND out_slot IS NOT NULL', [userId]);
    await query(
      'UPDATE user_cats SET out_slot = array_position($2::text[], cat_id) WHERE user_id = $1 AND cat_id = ANY($2::text[])',
      [userId, catIds],
    );
    return true;
  });
}
