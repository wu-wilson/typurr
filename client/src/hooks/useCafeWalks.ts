import { useCallback, useState } from 'react';

import type { Offset } from '../components/common/catMoves';
import type { CafeSpot } from '../components/Room/cafeLayout';

type CafeWalk =
  | { id: string; way: 'in' }
  | { id: string; way: 'over'; from: Offset }
  | { id: string; way: 'home'; spot: CafeSpot; walking: boolean };

interface UseCafeWalksResult {
  walks: CafeWalk[];
  end: (id: string, way: CafeWalk['way']) => void;
}

export function useCafeWalks(cats: string[], seated: { id: string; spot: CafeSpot }[], still: boolean, between: (from: CafeSpot, to: CafeSpot) => Offset): UseCafeWalksResult {
  const [last, setLast] = useState({ cats, seated });
  const [walks, setWalks] = useState<CafeWalk[]>([]);

  if (cats.join() !== last.cats.join()) {
    setLast({ cats, seated });
    const walkOf = (id: string): CafeWalk | undefined => walks.find((walk) => walk.id === id);
    const spotOf = (id: string): CafeSpot | undefined => last.seated.find((each) => each.id === id)?.spot;
    const changed = new Map<string, CafeWalk | null>();
    for (const { id, spot } of seated) {
      const walk = walkOf(id);
      const was = spotOf(id);
      if (walk?.way === 'home') {
        const poofingInSpot = walk.spot === spot && !walk.walking;
        changed.set(id, poofingInSpot ? null : { id, way: 'in' });
      } else if (!was) changed.set(id, { id, way: 'in' });
      else if (was !== spot) changed.set(id, { id, way: 'over', from: between(was, spot) });
    }
    for (const { id, spot } of last.seated) {
      if (!cats.includes(id)) changed.set(id, { id, way: 'home', spot, walking: walkOf(id) !== undefined });
      else if (!seated.some((each) => each.id === id)) changed.set(id, null);
    }
    setWalks(still ? [] : [...walks.filter(({ id }) => !changed.has(id)), ...[...changed.values()].flatMap((walk) => (walk ? [walk] : []))]);
  } else if (still && walks.length > 0) {
    setWalks([]);
  }

  const end = useCallback((id: string, way: CafeWalk['way']) => setWalks((now) => now.filter((walk) => walk.id !== id || walk.way !== way)), []);
  return { walks, end };
}
