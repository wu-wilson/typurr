import { create } from 'zustand';

export const useCapsLock = create<boolean>(() => false);

function noteCapsLock(event: KeyboardEvent | MouseEvent): void {
  const carriesModifiers = typeof event.getModifierState === 'function';
  if (carriesModifiers) useCapsLock.setState(event.getModifierState('CapsLock'));
}

window.addEventListener('keydown', noteCapsLock);
window.addEventListener('keyup', noteCapsLock);
window.addEventListener('mousedown', noteCapsLock);
