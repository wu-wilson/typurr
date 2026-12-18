import { useSyncExternalStore } from 'react';

/** Whether caps lock was on at the last key or press, kept as screens change, so a note mounted anew knows at once. */
let on = false;
const listeners = new Set<() => void>();

/**
 * Notes caps lock from a key, Caps Lock's own included, or a press, as on Next test.
 * @param event - The key or the press
 */
function read(event: KeyboardEvent | MouseEvent): void {
  // Some synthetic key events carry no modifier state at all.
  if (typeof event.getModifierState !== 'function' || event.getModifierState('CapsLock') === on) return;
  on = !on;
  for (const listener of listeners) listener();
}

window.addEventListener('keydown', read);
window.addEventListener('keyup', read);
window.addEventListener('mousedown', read);

/**
 * Listens for caps lock to change.
 * @param listener - Called on each change
 * @returns A function that stops listening
 */
function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Whether caps lock is on, as the last key or press anywhere in the app said, so it shows before a test starts.
 * @returns True while caps lock is on, false until a key or press says so
 */
export function useCapsLock(): boolean {
  return useSyncExternalStore(subscribe, () => on);
}
