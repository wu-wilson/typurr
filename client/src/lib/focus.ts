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
  // A tabindex already there belongs to the page, or to a call still waiting to release it, so it stays.
  if (main.hasAttribute('tabindex')) {
    main.focus({ preventScroll: true });
    return;
  }
  // A `main` its page didn't make focusable stays focusable only until the reader moves on, so a click on plain text
  // keeps Tab where the reader is.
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
