import { query } from './db';

import { oddsFor } from '../lib/odds';

import { BOX_COST } from '../constants';

import type { ByRarity, Rarity } from '../lib/odds';

export interface UnmetCat {
  id: string;
  rarity: Rarity;
  look: 'light' | 'dark';
}

interface Shop {
  cost: number;
  odds: ByRarity;
  left: ByRarity;
}

export async function loadUnmetCats(userId: number): Promise<UnmetCat[]> {
  const { rows } = await query<UnmetCat>(
    `SELECT id, rarity, look FROM cats
      WHERE NOT EXISTS (SELECT 1 FROM user_cats WHERE user_id = $1 AND cat_id = cats.id)`,
    [userId],
  );
  return rows;
}

export function countByRarity(cats: UnmetCat[]): ByRarity {
  const left: ByRarity = { common: 0, rare: 0, legendary: 0 };
  for (const cat of cats) left[cat.rarity] += 1;
  return left;
}

export async function getShop(userId: number): Promise<Shop> {
  const left = countByRarity(await loadUnmetCats(userId));
  return { cost: BOX_COST, odds: oddsFor(left), left };
}
