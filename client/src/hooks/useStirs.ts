import { useCallback, useEffect, useEffectEvent, useState } from 'react';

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
  const { least, most } = every;

  if (stir && !candidates.some((candidate) => candidate.id === stir.id)) setStir(null);

  const start = useEffectEvent(() => {
    setTurn((count) => count + 1);
    if (quiet || document.hidden || candidates.length === 0) return;
    const { id, moves } = candidates[Math.floor(Math.random() * candidates.length)];
    setStir({ id, move: moves[Math.floor(Math.random() * moves.length)] });
  });

  useEffect(() => {
    if (stir) return;
    const timer = window.setTimeout(start, least + Math.random() * (most - least));
    return () => window.clearTimeout(timer);
  }, [stir, turn, least, most]);

  const settle = useCallback(() => setStir(null), []);
  return { stir, settle };
}
