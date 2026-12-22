/** Elements that take keys themselves. */
const CONTROLS = 'a[href], button, input, select, textarea, summary, [contenteditable="true"], [role="button"], [role="switch"], [tabindex]:not([tabindex="-1"])';

/**
 * Whether a reveal or a sheet holds the app inert, so nothing under it acts on a key.
 * @returns True while one is open
 */
export function appInert(): boolean {
  return document.getElementById('root')?.inert === true;
}

/**
 * Whether keys pressed on an element stay off the page, so typing doesn't reach the test.
 * @param element - The focused element, or a key's target
 * @returns True for a control, and for anything at all while a reveal or a sheet holds the app inert, with focus inside
 *   it or fallen to the body under it. False for the page, `main` or a heading
 */
export function keepsKeys(element: EventTarget | null): boolean {
  if (appInert()) return true;
  return element instanceof HTMLElement && element.matches(CONTROLS);
}

/**
 * Whether a key press is a character's, rather than a shortcut's or a named key's, like Tab.
 * @param event - The key press
 * @returns True for one character with no Ctrl, Alt or Cmd held
 */
export function isCharacterKey(event: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'altKey' | 'metaKey'>): boolean {
  return event.key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey;
}

/**
 * Whether focus has fallen to the page, where a route change or a closing modal leaves it.
 * @returns True when focus sits on nothing, the body or `main`, the one time a control that just went hands focus on,
 *   so it never takes focus from where the player put it
 */
export function isFocusLost(): boolean {
  const active = document.activeElement;
  return !active || active === document.body || active.tagName === 'MAIN';
}

/** Moves focus to the page's `main`, doing nothing on a page without one. */
export function focusMain(): void {
  const main = document.querySelector('main');
  if (!main) return;
  // A tabindex already there is from an earlier call still waiting to release it, so it stays.
  if (main.hasAttribute('tabindex')) {
    main.focus({ preventScroll: true });
    return;
  }
  // It stays focusable only until the reader moves on, so a click on plain text keeps Tab where the reader is.
  const release = (): void => {
    main.removeAttribute('tabindex');
    main.removeEventListener('blur', release);
    main.removeEventListener('pointerdown', release);
  };
  main.setAttribute('tabindex', '-1');
  main.focus({ preventScroll: true });
  main.addEventListener('blur', release);
  main.addEventListener('pointerdown', release);
}

/**
 * Puts an input's caret at its end, where typing goes on, wherever a click, a tap or a key moved it.
 * @param input - The input
 */
export function caretToEnd(input: HTMLInputElement): void {
  const end = input.value.length;
  if (input.selectionStart !== end || input.selectionEnd !== end) input.setSelectionRange(end, end);
}
