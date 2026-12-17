/** A cat the account has met. */
export interface OwnedCat {
  id: string;
  /** ISO time of the meeting. */
  metAt: string;
  /** Which starter box it came from, or null for a shop cat. */
  starterSlot: 1 | 2 | 3 | null;
  /** Its seat in the cafe, 1 to 8, or null when it's home. */
  out: number | null;
}
