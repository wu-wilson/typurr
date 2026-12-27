import { BASE_ODDS } from '../constants';

export type Rarity = keyof typeof BASE_ODDS;

export type ByRarity = Record<Rarity, number>;

const RARITIES: Rarity[] = ['common', 'rare', 'legendary'];

export function oddsFor(left: ByRarity): ByRarity {
  const open = RARITIES.filter((rarity) => left[rarity] > 0);
  const total = open.reduce((sum, rarity) => sum + BASE_ODDS[rarity], 0);
  const odds: ByRarity = { common: 0, rare: 0, legendary: 0 };
  if (total === 0) return odds;

  const scaled = open.map((rarity) => BASE_ODDS[rarity] * 100);
  open.forEach((rarity, i) => {
    odds[rarity] = Math.floor(scaled[i] / total);
  });
  const leftover = 100 - open.reduce((sum, rarity) => sum + odds[rarity], 0);
  const byLargestRemainder = open.map((_, i) => i).sort((a, b) => (scaled[b] % total) - (scaled[a] % total));
  byLargestRemainder.slice(0, leftover).forEach((i) => {
    odds[open[i]] += 1;
  });
  return odds;
}

export function rollRarity(odds: ByRarity, roll: number): Rarity | null {
  let edge = 0;
  for (const rarity of RARITIES) {
    edge += odds[rarity];
    if (roll < edge) return rarity;
  }
  return null;
}
