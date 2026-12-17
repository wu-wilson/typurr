import { BASE_ODDS } from '../constants';

/** A cat's rarity, as the `cats` table's check allows. */
export type Rarity = keyof typeof BASE_ODDS;

/** One whole number for each rarity. */
export type ByRarity = Record<Rarity, number>;

/** The rarities in the order the roll walks them. */
const RARITIES: Rarity[] = ['common', 'rare', 'legendary'];

/**
 * The shop's odds for what's left: a rarity with no cat left gets 0, and its share is split among the rest in proportion.
 * @param left - How many unmet cats each rarity has
 * @returns Whole percentages that add up to 100, or all 0 when every cat is met
 */
export function oddsFor(left: ByRarity): ByRarity {
  const open = RARITIES.filter((rarity) => left[rarity] > 0);
  const total = open.reduce((sum, rarity) => sum + BASE_ODDS[rarity], 0);
  const odds: ByRarity = { common: 0, rare: 0, legendary: 0 };
  if (total === 0) return odds;

  // Largest remainder: round every share down, then hand the leftover points to the shares that lost the most. The
  // remainders are whole numbers, so equal shares tie exactly and the stable sort keeps them in roll order.
  const scaled = open.map((rarity) => BASE_ODDS[rarity] * 100);
  open.forEach((rarity, i) => {
    odds[rarity] = Math.floor(scaled[i] / total);
  });
  const leftover = 100 - open.reduce((sum, rarity) => sum + odds[rarity], 0);
  const byRemainder = open.map((_, i) => i).sort((a, b) => (scaled[b] % total) - (scaled[a] % total));
  byRemainder.slice(0, leftover).forEach((i) => {
    odds[open[i]] += 1;
  });
  return odds;
}

/**
 * Pick a rarity at the given odds.
 * @param odds - Whole percentages that add up to 100, from `oddsFor`
 * @param roll - A uniform whole number from 0 to 99
 * @returns The rarity the roll lands in, or `null` when every share is 0
 */
export function rollRarity(odds: ByRarity, roll: number): Rarity | null {
  let edge = 0;
  for (const rarity of RARITIES) {
    edge += odds[rarity];
    if (roll < edge) return rarity;
  }
  return null;
}
