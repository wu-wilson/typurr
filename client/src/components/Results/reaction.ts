import { BODY_REACH } from '../common/catMoves';

import type { CatMove } from '../common/catMoves';

const ROUGH_SHARE_OF_BEST = 0.75;
const ROUGH_ACCURACY = 90;

export interface Reaction {
  move?: CatMove;
  reach: number;
  label?: string;
  line: string | null;
}

interface ReactionInput {
  name: string | null;
  best: boolean | null;
  wpm: number;
  accuracy: number;
  previousBest: number | null;
}

export function reactionFor({ name, best, wpm, accuracy, previousBest }: ReactionInput): Reaction {
  if (!name) return { reach: 0, line: 'The bed is empty (for now).' };
  const sitting: Reaction = { reach: 0, label: `${name}, sitting`, line: null };
  if (best === null) return sitting;
  if (best) return { move: 'cheer', reach: 0, label: `${name}, cheering`, line: `${name} is very impressed.` };
  if (accuracy < ROUGH_ACCURACY || (previousBest !== null && wpm < previousBest * ROUGH_SHARE_OF_BEST)) {
    return { move: 'stretch', reach: BODY_REACH, label: `${name}, mid stretch`, line: `${name} stretches. Shake it off.` };
  }
  return { ...sitting, move: 'slowBlink', line: `${name} gives you a slow blink.` };
}
