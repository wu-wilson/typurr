import type { CatMove } from '../common/catMoves';

/** A test under this share of its combination's best reads as rough. */
const ROUGH_SHARE = 0.75;

/** Accuracy under this reads as rough. */
const ROUGH_ACCURACY = 90;

/** How far a stretch reaches past a sitting cat's box to the right, in art pixels: the body stretches out from the head. */
const STRETCH_REACH = 14;

/** How the worn cat takes a result: what it does before it sits again, how it's named, and the line beside it. */
export interface Reaction {
  /** What the cat does as the result shows, before it sits again. */
  move?: CatMove;
  /** How far the move reaches right of the cat's box, in art pixels, which the line beside it keeps clear of. */
  reach: number;
  /** Names the cat, or nothing with no cat. */
  label?: string;
  /** A few words on how the cat feels, or on the empty bed. Null when there's nothing to say. */
  line: string | null;
}

/** What the reaction depends on. */
interface ReactionInput {
  /** The worn cat's name, or null for a guest and before the first cat. */
  name: string | null;
  /** The test is a new best. Null while it saves and for another account's test. */
  best: boolean | null;
  wpm: number;
  accuracy: number;
  /** The best it was compared with, or null for the first in its combination. */
  previousBest: number | null;
}

/**
 * Picks the cat's reaction: a cheer for a new best, a stretch for a rough test (never a frown), else a slow blink.
 * @param input - The cat and the result
 * @returns The reaction
 */
export function reactionFor({ name, best, wpm, accuracy, previousBest }: ReactionInput): Reaction {
  if (!name) return { reach: 0, line: 'The bed is empty (for now).' };
  const sitting: Reaction = { reach: 0, label: `${name}, sitting`, line: null };
  if (best === null) return sitting;
  if (best) return { move: 'cheer', reach: 0, label: `${name}, cheering`, line: `${name} is very impressed.` };
  if (accuracy < ROUGH_ACCURACY || (previousBest !== null && wpm < previousBest * ROUGH_SHARE)) {
    return { move: 'stretch', reach: STRETCH_REACH, label: `${name}, mid stretch`, line: `${name} stretches. Shake it off.` };
  }
  return { ...sitting, move: 'slowBlink', line: `${name} gives you a slow blink.` };
}
