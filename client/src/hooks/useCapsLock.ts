import { create } from 'zustand';

/** Whether caps lock was on at the last key or press anywhere, kept as screens change, so a note mounted anew knows at once. */
export const useCapsLock = create<boolean>(() => false);

/**
 * Notes caps lock from a key, Caps Lock's own included, or a press, as on Next test.
 * @param event - The key or the press
 */
function read(event: KeyboardEvent | MouseEvent): void {
  // Some synthetic key events carry no modifier state at all.
  if (typeof event.getModifierState === 'function') useCapsLock.setState(event.getModifierState('CapsLock'));
}

window.addEventListener('keydown', read);
window.addEventListener('keyup', read);
window.addEventListener('mousedown', read);
