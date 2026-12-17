import { randomInt } from 'node:crypto';

import { loadOwnedCats, OWNED_CAT_COLUMNS, toOwnedCat } from './cats';
import { query, transaction } from './db';
import { countByRarity, loadUnmetCats } from './shop';
import { countKibble, lockUser } from './users';

import { firstFree } from '../lib/firstFree';
import { oddsFor, rollRarity } from '../lib/odds';

import { BOX_COST, SEATS, STARTER_BOXES } from '../constants';

import type { OwnedCat, OwnedCatRow } from './cats';
import type { UnmetCat } from './shop';

/** Which kind of box to open. */
type BoxKind = 'starter' | 'shop';

/** What opening a box comes to. */
type BoxOutcome =
  | { status: 'opened'; cat: OwnedCat; kibble: number; worn: string | null }
  | { status: 'short'; kibble: number }
  | { status: 'noStarter' }
  | { status: 'allMet' };

/**
 * Pick one cat at random.
 * @param cats - The cats to pick from
 * @returns One of them, or `null` when there are none
 */
function pick(cats: UnmetCat[]): UnmetCat | null {
  return cats.length === 0 ? null : cats[randomInt(cats.length)];
}

/**
 * Roll a starter box: its own rarity and look, then any unmet cat of its rarity, then any unmet cat.
 * @param unmet - The cats the account hasn't met
 * @param slot - The starter box, 1 to 3
 * @returns The cat, or `null` when every cat is met
 */
function rollStarter(unmet: UnmetCat[], slot: number): UnmetCat | null {
  const box = STARTER_BOXES[slot - 1];
  const ofRarity = unmet.filter((cat) => cat.rarity === box.rarity);
  return pick(ofRarity.filter((cat) => box.look === null || cat.look === box.look)) ?? pick(ofRarity) ?? pick(unmet);
}

/**
 * Roll a shop box: a rarity at the odds the shop prints, then a cat of that rarity.
 * @param unmet - The cats the account hasn't met
 * @returns The cat, or `null` when every cat is met
 */
function rollShop(unmet: UnmetCat[]): UnmetCat | null {
  const rarity = rollRarity(oddsFor(countByRarity(unmet)), randomInt(100));
  return pick(unmet.filter((cat) => cat.rarity === rarity));
}

/**
 * Open a box under the account's lock, wearing the new cat if none is worn and seating it if a seat is free.
 * @param userId - The account
 * @param requestId - The browser's idempotency key for this box, which answers with the cat that box held when repeated
 * @param kind - A starter box, which takes the next free starter slot, or a shop box, which costs 100
 * @returns The cat with the balance and worn cat after it, why no box opened (too little kibble, no starter box left,
 *   or every cat met), or a thrown public 401 when the account was deleted meanwhile
 */
export async function openBox(userId: number, requestId: string, kind: BoxKind): Promise<BoxOutcome> {
  return transaction(async () => {
    const user = await lockUser(userId);
    const { rows: prior } = await query<OwnedCatRow>(
      `SELECT ${OWNED_CAT_COLUMNS} FROM user_cats WHERE user_id = $1 AND request_id = $2`,
      [userId, requestId],
    );
    if (prior.length > 0) {
      return { status: 'opened', cat: toOwnedCat(prior[0]), kibble: await countKibble(userId), worn: user.wornCatId };
    }

    const owned = await loadOwnedCats(userId);
    let starterSlot: number | null = null;
    if (kind === 'starter') {
      starterSlot = firstFree(owned.map((cat) => cat.starter_slot), STARTER_BOXES.length);
      if (starterSlot === null) return { status: 'noStarter' };
    } else {
      const kibble = await countKibble(userId);
      if (kibble < BOX_COST) return { status: 'short', kibble };
    }

    const unmet = await loadUnmetCats(userId);
    const cat = starterSlot === null ? rollShop(unmet) : rollStarter(unmet, starterSlot);
    if (!cat) return { status: 'allMet' };

    const { rows } = await query<OwnedCatRow>(
      `INSERT INTO user_cats (user_id, cat_id, starter_slot, request_id, out_slot)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ${OWNED_CAT_COLUMNS}`,
      [userId, cat.id, starterSlot, requestId, firstFree(owned.map((row) => row.out_slot), SEATS)],
    );
    // The first cat met is worn at once, and nothing takes a coat off, so a worn cat stays worn until another is chosen.
    if (user.wornCatId === null) {
      await query('UPDATE users SET worn_cat_id = $2 WHERE id = $1', [userId, cat.id]);
    }
    return { status: 'opened', cat: toOwnedCat(rows[0]), kibble: await countKibble(userId), worn: user.wornCatId ?? cat.id };
  });
}
