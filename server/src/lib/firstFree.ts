export function firstFree(taken: (number | null)[], count: number): number | null {
  for (let n = 1; n <= count; n++) {
    if (!taken.includes(n)) return n;
  }
  return null;
}
