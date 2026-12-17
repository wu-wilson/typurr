/** Keys that press the focused control: Enter on every keydown, repeats too, and Space as it comes up. */
const PRESS_KEYS = new Set(['Enter', ' ']);

/** Keeps a held Enter or Space to the element it went down on, called once as the app starts. */
export function guardHeldKeys(): void {
  // Once a press moves focus, its repeats and its release are stopped before the browser or any handler sees them, so
  // they never press what took focus. A key held where focus stays, as in the typing test, repeats as usual.
  const downOn = new Map<string, EventTarget | null>();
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
