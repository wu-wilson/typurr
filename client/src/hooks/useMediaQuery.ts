import { useSyncExternalStore } from 'react';

/** A media query the app follows: how to hear of a change, and whether it matches now. */
interface FollowedQuery {
  subscribe: (onChange: () => void) => () => void;
  matches: () => boolean;
}

/** Each query's one list, shared by every component that asks, so a change redraws them all in one render. */
const FOLLOWED = new Map<string, FollowedQuery>();

/**
 * The shared list for a query, made the first time it's asked for.
 * @param query - A media query list string
 * @returns How to follow it
 */
function follow(query: string): FollowedQuery {
  let followed = FOLLOWED.get(query);
  if (!followed) {
    const list = window.matchMedia(query);
    // One list tells every listener in the same change, where a list each would answer one at a time, and the cafe
    // could end a cat's walk for Reduce motion a render before the cat holds still.
    const listeners = new Set<() => void>();
    list.addEventListener('change', () => listeners.forEach((listener) => listener()));
    followed = {
      subscribe: (onChange) => {
        listeners.add(onChange);
        return () => {
          listeners.delete(onChange);
        };
      },
      matches: () => list.matches,
    };
    FOLLOWED.set(query, followed);
  }
  return followed;
}

/**
 * Tracks whether a CSS media query matches, updating as the viewport changes.
 * @param query - A media query list string, e.g. `(min-width: 768px)`
 * @returns True while the query matches
 */
export function useMediaQuery(query: string): boolean {
  const { subscribe, matches } = follow(query);
  return useSyncExternalStore(subscribe, matches);
}
