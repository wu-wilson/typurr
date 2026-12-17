import { FOREIGN_KEY_VIOLATION, query, sqlState, transaction } from './db';
import { lockUser } from './users';

import { HttpError } from '../lib/httpError';

/** A cat the account has met, as every endpoint and the file send it. */
export interface OwnedCat {
  id: string;
  /** ISO 8601, UTC. */
  metAt: string;
  /** Which starter box it came from, or `null` for a shop cat. */
  starterSlot: 1 | 2 | 3 | null;
  /** Its seat in the cafe, 1 to 8, or `null` when it's home. */
  out: number | null;
}

/** A `user_cats` row as `OWNED_CAT_COLUMNS` selects it. */
export interface OwnedCatRow {
  cat_id: string;
  met_at: Date;
  starter_slot: number | null;
  out_slot: number | null;
}

/** What `GET /api/cats/:id` answers: the account's tests worn with one cat it has met. */
interface CatPage {
  /** Tests worn with this cat, across every mode. */
  testsTogether: number;
  /** The highest wpm among them, or `null` before the first. */
  bestTogether: number | null;
}

/** What `PUT /api/me/worn` and `PUT /api/me/profile` change. */
export type CatChoice = 'worn' | 'profile';

/** The columns `toOwnedCat` reads. */
export const OWNED_CAT_COLUMNS = 'cat_id, met_at, starter_slot, out_slot';

/** Points the worn or profile column at a cat, which its composite foreign key refuses unless the account has met it. */
const CHOOSE_SQL: Record<CatChoice, string> = {
  worn: 'UPDATE users SET worn_cat_id = $2 WHERE id = $1',
  profile: 'UPDATE users SET profile_cat_id = $2 WHERE id = $1',
};

/**
 * Narrow a starter slot column, which the table checks to 1 to 3.
 * @param value - The column's value
 * @returns The slot, or `null` for a shop cat
 */
function toStarterSlot(value: number | null): 1 | 2 | 3 | null {
  return value === 1 || value === 2 || value === 3 ? value : null;
}

/**
 * Shape a `user_cats` row for the API.
 * @param row - A row selected with `OWNED_CAT_COLUMNS`
 * @returns The cat as the API sends it
 */
export function toOwnedCat(row: OwnedCatRow): OwnedCat {
  return {
    id: row.cat_id,
    metAt: row.met_at.toISOString(),
    starterSlot: toStarterSlot(row.starter_slot),
    out: row.out_slot,
  };
}

/**
 * Load every cat an account has met.
 * @param userId - The account
 * @returns Its cats, oldest met first
 */
export async function loadOwnedCats(userId: number): Promise<OwnedCatRow[]> {
  const { rows } = await query<OwnedCatRow>(
    `SELECT ${OWNED_CAT_COLUMNS} FROM user_cats WHERE user_id = $1 ORDER BY met_at, cat_id`,
    [userId],
  );
  return rows;
}

/**
 * Load the tests an account wore one cat for.
 * @param userId - The account
 * @param catId - The cat
 * @returns Their count and best, `null` when the account hasn't met that cat, so an unmet cat stays a surprise, or a
 *   thrown public 401 when the account was deleted meanwhile
 */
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

/**
 * Wear a cat, or pick it as the profile picture.
 * @param userId - The account
 * @param catId - The cat, which the account must have met
 * @param choice - Which one to point at it
 * @returns `true` once chosen, `false` when the account hasn't met the cat and nothing changed, or a thrown public 401
 *   when the account was deleted meanwhile
 */
export async function chooseCat(userId: number, catId: string, choice: CatChoice): Promise<boolean> {
  // One update, which takes the row's NO KEY UPDATE lock as `lockUser` does, so it takes turns with the other writers.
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

/**
 * Set who's out in the cafe, sending everyone else home.
 * @param userId - The account
 * @param catIds - The cats out, in seat order, each once and eight at most
 * @returns `true` once seated, `false` when the account hasn't met one of them and nothing changed, or a thrown public
 *   401 when the account was deleted meanwhile
 */
export async function seatCats(userId: number, catIds: string[]): Promise<boolean> {
  return transaction(async () => {
    await lockUser(userId);
    const owned = await query<{ count: number }>(
      'SELECT count(*) AS count FROM user_cats WHERE user_id = $1 AND cat_id = ANY($2::text[])',
      [userId, catIds],
    );
    if (owned.rows[0].count !== catIds.length) return false;
    // The seat key is checked row by row, so everyone goes home before each cat takes its place in the list.
    await query('UPDATE user_cats SET out_slot = NULL WHERE user_id = $1 AND out_slot IS NOT NULL', [userId]);
    await query(
      'UPDATE user_cats SET out_slot = array_position($2::text[], cat_id) WHERE user_id = $1 AND cat_id = ANY($2::text[])',
      [userId, catIds],
    );
    return true;
  });
}
