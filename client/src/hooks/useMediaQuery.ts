import { useSyncExternalStore } from 'react';

interface SharedQuery {
  subscribe: (onChange: () => void) => () => void;
  matches: () => boolean;
}

const SHARED = new Map<string, SharedQuery>();

function sharedQuery(query: string): SharedQuery {
  let shared = SHARED.get(query);
  if (!shared) {
    const list = window.matchMedia(query);
    const listeners = new Set<() => void>();
    list.addEventListener('change', () => listeners.forEach((listener) => listener()));
    shared = {
      subscribe: (onChange) => {
        listeners.add(onChange);
        return () => {
          listeners.delete(onChange);
        };
      },
      matches: () => list.matches,
    };
    SHARED.set(query, shared);
  }
  return shared;
}

export function useMediaQuery(query: string): boolean {
  const { subscribe, matches } = sharedQuery(query);
  return useSyncExternalStore(subscribe, matches);
}
