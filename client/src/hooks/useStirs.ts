import { useCallback, useEffect, useRef, useState } from 'react';

import type { CatMove } from '../components/common/catMoves';

/** A cat that could stir for a moment, and what it may do. */
export interface StirCandidate {
  id: string;
  moves: CatMove[];
}

/** The wait between one stir and the next (ms), picked anew each time between the two. */
interface StirEvery {
  least: number;
  most: number;
}

/** Result of {@link useStirs}. */
interface UseStirsResult {
  /** The cat stirring and what it's doing, or null. */
  stir: { id: string; move: CatMove } | null;
  /** Ends the stir once it has played, and starts the wait for the next. */
  settle: () => void;
}

/**
 * Every so often, one cat stirs for a moment, then rests again, as the cafe's cats and the worn cat on the card do.
 * @param candidates - The cats that could stir now, and what each may do, a move listed twice coming twice as often
 * @param quiet - Whether everyone should stay still for now, as for Reduce motion
 * @param every - The least and most wait between stirs (ms), picked at random between them each time, so nobody stirs
 *   at once
 * @returns The cat stirring, and a way to end its stir
 */
export function useStirs(candidates: StirCandidate[], quiet: boolean, every: StirEvery): UseStirsResult {
  const [stir, setStir] = useState<{ id: string; move: CatMove } | null>(null);
  // Each wait, so a turn that passes starts the next.
  const [turn, setTurn] = useState(0);
  const latest = useRef({ candidates, quiet });
  const { least, most } = every;

  // A stir whose cat has gone, or left its spot, ends with it.
  if (stir && !candidates.some((candidate) => candidate.id === stir.id)) setStir(null);

  useEffect(() => {
    latest.current = { candidates, quiet };
  });

  // A turn that comes while everyone should stay still, the tab is hidden or nobody can stir passes to the next.
  useEffect(() => {
    if (stir) return undefined;
    const timer = window.setTimeout(
      () => {
        const { candidates: now, quiet: still } = latest.current;
        if (still || document.hidden || now.length === 0) {
          setTurn((count) => count + 1);
          return;
        }
        const { id, moves } = now[Math.floor(Math.random() * now.length)];
        setStir({ id, move: moves[Math.floor(Math.random() * moves.length)] });
      },
      least + Math.random() * (most - least),
    );
    return () => window.clearTimeout(timer);
  }, [stir, turn, least, most]);

  const settle = useCallback(() => setStir(null), []);
  return { stir, settle };
}
