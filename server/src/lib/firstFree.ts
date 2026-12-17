/**
 * Find the lowest number from 1 to `count` that isn't taken, for a starter box, a seat or an earning slot.
 * @param taken - The numbers in use, where a null is skipped
 * @param count - How many numbers there are
 * @returns The lowest free number, or `null` when every one is taken
 */
export function firstFree(taken: (number | null)[], count: number): number | null {
  for (let n = 1; n <= count; n++) {
    if (!taken.includes(n)) return n;
  }
  return null;
}
