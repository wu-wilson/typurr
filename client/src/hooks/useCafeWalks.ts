import { useCallback, useState } from 'react';

import type { Offset } from '../components/common/catMoves';
import type { CafeSpot } from '../components/Room/cafeLayout';

/** A cat on its way: walking in to its spot, walking over to it from the spot it had, or poofing out where it was. */
type CafeWalk =
  | { id: string; way: 'in' }
  /** `from` is the spot it had, measured from its new spot as the walk began. */
  | { id: string; way: 'over'; from: Offset }
  /** Poofing out in its spot, or `walking` on its way to one. */
  | { id: string; way: 'home'; spot: CafeSpot; walking: boolean };

/** Result of {@link useCafeWalks}. */
interface UseCafeWalksResult {
  /** The walks under way. */
  walks: CafeWalk[];
  /** Ends a cat's walk once it has played. Asked again, it does nothing. */
  end: (id: string, way: CafeWalk['way']) => void;
}

/**
 * The walks a change in who's out sets off: walking in, poofing out where it is, or walking over to a new spot.
 * @param cats - The cats out, in seat order. Those out as the cafe opens stay put
 * @param seated - Each cat's spot
 * @param still - Whether Reduce motion is on, which skips the walks
 * @param between - Where a walk from one spot to another sets off, from the second, in art pixels
 * @returns The walks under way, and a way to end one
 */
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
      // One poofing out that comes back to the spot it's leaving stays.
      if (walk?.way === 'home') changed.set(id, walk.spot === spot && !walk.walking ? null : { id, way: 'in' });
      else if (!was) changed.set(id, { id, way: 'in' });
      // From the spot it was in or heading for, though one on its way sets off from where it stands.
      else if (was !== spot) changed.set(id, { id, way: 'over', from: between(was, spot) });
    }
    for (const { id, spot } of last.seated) {
      if (!cats.includes(id)) changed.set(id, { id, way: 'home', spot, walking: walkOf(id) !== undefined });
    }
    setWalks(still ? [] : [...walks.filter(({ id }) => !changed.has(id)), ...[...changed.values()].flatMap((walk) => (walk ? [walk] : []))]);
  } else if (still && walks.length > 0) {
    // Reduce motion turned on mid walk ends the walk, seating a cat walking in or over and sending home one poofing out,
    // so it never plays again once motion is back.
    setWalks([]);
  }

  const end = useCallback((id: string, way: CafeWalk['way']) => setWalks((now) => now.filter((walk) => walk.id !== id || walk.way !== way)), []);
  return { walks, end };
}
