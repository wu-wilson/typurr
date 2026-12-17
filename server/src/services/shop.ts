import { query } from './db';

import { oddsFor } from '../lib/odds';

import { BOX_COST } from '../constants';

import type { ByRarity, Rarity } from '../lib/odds';

/** A cat the account hasn't met yet, with what the roll needs. */
export interface UnmetCat {
  id: string;
  rarity: Rarity;
  look: 'light' | 'dark';
}

/** What `GET /api/shop` answers. */
interface Shop {
  cost: number;
  /** Whole percentages that add up to 100, exactly the ones the roll uses, or all 0 once every cat is met. */
  odds: ByRarity;
  /** Unmet cats of each rarity. */
  left: ByRarity;
}

/**
 * Load the cats an account hasn't met.
 * @param userId - The account
 * @returns The unmet cats, by id
 */
export async function loadUnmetCats(userId: number): Promise<UnmetCat[]> {
  const { rows } = await query<UnmetCat>(
    `SELECT id, rarity, look FROM cats
      WHERE NOT EXISTS (SELECT 1 FROM user_cats WHERE user_id = $1 AND cat_id = cats.id)
      ORDER BY id`,
    [userId],
  );
  return rows;
}

/**
 * Count cats by rarity.
 * @param cats - Unmet cats
 * @returns How many of each rarity
 */
export function countByRarity(cats: UnmetCat[]): ByRarity {
  const left: ByRarity = { common: 0, rare: 0, legendary: 0 };
  for (const cat of cats) left[cat.rarity] += 1;
  return left;
}

/**
 * Load the shop: a box's cost, the odds that apply and the cats left.
 * @param userId - The account
 * @returns The shop
 */
export async function getShop(userId: number): Promise<Shop> {
  const left = countByRarity(await loadUnmetCats(userId));
  return { cost: BOX_COST, odds: oddsFor(left), left };
}
