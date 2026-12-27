import { useSyncExternalStore } from 'react';

interface FollowedQuery {
  subscribe: (onChange: () => void) => () => void;
  matches: () => boolean;
}

const FOLLOWED = new Map<string, FollowedQuery>();

function follow(query: string): FollowedQuery {
  let followed = FOLLOWED.get(query);
  if (!followed) {
    const list = window.matchMedia(query);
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

export function useMediaQuery(query: string): boolean {
  const { subscribe, matches } = follow(query);
  return useSyncExternalStore(subscribe, matches);
}
