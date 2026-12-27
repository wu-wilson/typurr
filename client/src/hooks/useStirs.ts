import { useCallback, useEffect, useRef, useState } from 'react';

import type { CatMove } from '../components/common/catMoves';

export interface StirCandidate {
  id: string;
  moves: CatMove[];
}

interface StirEvery {
  least: number;
  most: number;
}

interface UseStirsResult {
  stir: { id: string; move: CatMove } | null;
  settle: () => void;
}

export function useStirs(candidates: StirCandidate[], quiet: boolean, every: StirEvery): UseStirsResult {
  const [stir, setStir] = useState<{ id: string; move: CatMove } | null>(null);
  const [turn, setTurn] = useState(0);
  const latest = useRef({ candidates, quiet });
  const { least, most } = every;

  if (stir && !candidates.some((candidate) => candidate.id === stir.id)) setStir(null);

  useEffect(() => {
    latest.current = { candidates, quiet };
  });

  useEffect(() => {
    if (stir) return;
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
