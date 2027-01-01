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
import type { BoxKind } from '../schemas/openBoxBody';

type BoxOutcome =
  | { status: 'opened'; cat: OwnedCat; kibble: number; worn: string | null }
  | { status: 'short'; kibble: number }
  | { status: 'noStarter' }
  | { status: 'allMet' };

function pick(cats: UnmetCat[]): UnmetCat | null {
  return cats.length === 0 ? null : cats[randomInt(cats.length)];
}

function rollStarter(unmet: UnmetCat[], slot: number): UnmetCat | null {
  const box = STARTER_BOXES[slot - 1];
  const ofRarity = unmet.filter((cat) => cat.rarity === box.rarity);
  return pick(ofRarity.filter((cat) => box.look === null || cat.look === box.look)) ?? pick(ofRarity) ?? pick(unmet);
}

function rollShop(unmet: UnmetCat[]): UnmetCat | null {
  const rarity = rollRarity(oddsFor(countByRarity(unmet)), randomInt(100));
  return pick(unmet.filter((cat) => cat.rarity === rarity));
}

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
    if (user.wornCatId === null) {
      await query('UPDATE users SET worn_cat_id = $2 WHERE id = $1', [userId, cat.id]);
    }
    return { status: 'opened', cat: toOwnedCat(rows[0]), kibble: await countKibble(userId), worn: user.wornCatId ?? cat.id };
  });
}
