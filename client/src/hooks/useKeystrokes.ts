import { useState, useSyncExternalStore } from 'react';

/** Keystrokes that changed what's typed, as a store the test's own components listen to. */
export interface Keystrokes {
  /** Listens for each one, until the returned function stops it. */
  subscribe: (listener: () => void) => () => void;
  /** How many there have been. */
  count: () => number;
  /** Notes one and tells every listener. */
  note: () => void;
}

/**
 * Makes a keystroke store that lasts as long as the component calling it.
 * @returns The store, through which a keystroke redraws the words without redrawing the page around them
 */
export function useKeystrokeStore(): Keystrokes {
  const [store] = useState<Keystrokes>(() => {
    const listeners = new Set<() => void>();
    let count = 0;
    return {
      subscribe: (listener) => {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
      count: () => count,
      note: () => {
        count += 1;
        for (const listener of listeners) listener();
      },
    };
  });
  return store;
}

/**
 * Redraws the component that calls it with every keystroke that changes what's typed.
 * @param keystrokes - The test's keystroke store
 */
export function useKeystrokes(keystrokes: Keystrokes): void {
  useSyncExternalStore(keystrokes.subscribe, keystrokes.count);
}
