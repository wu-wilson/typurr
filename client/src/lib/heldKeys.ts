const PRESS_KEYS = new Set(['Enter', ' ']);

const downOn = new Map<string, EventTarget | null>();

export function guardHeldKeys(): void {
  const stop = (event: KeyboardEvent): void => {
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  const handleKeyDown = (event: KeyboardEvent): void => {
    if (!PRESS_KEYS.has(event.key)) return;
    if (!event.repeat) downOn.set(event.key, event.target);
    else if (downOn.get(event.key) !== event.target) stop(event);
  };
  const handleKeyUp = (event: KeyboardEvent): void => {
    if (!PRESS_KEYS.has(event.key)) return;
    if (downOn.get(event.key) !== event.target) stop(event);
    downOn.delete(event.key);
  };
  window.addEventListener('keydown', handleKeyDown, true);
  window.addEventListener('keyup', handleKeyUp, true);
}

export function holdBackPress(event: KeyboardEvent): void {
  if (!PRESS_KEYS.has(event.key)) return;
  event.preventDefault();
  downOn.set(event.key, null);
}
