import { create } from 'zustand';

export const useCapsLock = create<boolean>(() => false);

function read(event: KeyboardEvent | MouseEvent): void {
  if (typeof event.getModifierState === 'function') useCapsLock.setState(event.getModifierState('CapsLock'));
}

window.addEventListener('keydown', read);
window.addEventListener('keyup', read);
window.addEventListener('mousedown', read);
