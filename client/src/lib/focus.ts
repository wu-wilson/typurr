import { zoomedIn } from './geometry';

const PRESSED = 'a[href], button, input[type="checkbox"]';

const CONTROLS = 'a[href], button, input, select, textarea, summary, [contenteditable="true"], [role="button"], [role="switch"], [role="dialog"], [tabindex]:not([tabindex="-1"])';

export function appInert(): boolean {
  return document.getElementById('root')?.inert === true;
}

function keepsKeys(element: Element | null): boolean {
  if (appInert()) return true;
  return element !== null && element.matches(CONTROLS);
}

export function isCharacterKey(event: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'altKey' | 'metaKey'>): boolean {
  return event.key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey;
}

export function isInputMethodKey(event: Pick<KeyboardEvent, 'isComposing' | 'keyCode'>): boolean {
  // Safari sends the key that ends a composition once it's over, and only this code still marks it.
  return event.isComposing || event.keyCode === 229;
}

export function reachesPage(event: KeyboardEvent): boolean {
  const focused = document.activeElement;
  const isLetterOnControl = isCharacterKey(event) && event.key !== ' ' && focused?.matches(PRESSED);
  const kept = isLetterOnControl ? appInert() : keepsKeys(focused);
  return !event.defaultPrevented && !isInputMethodKey(event) && !kept;
}

export function isFocusLost(): boolean {
  const active = document.activeElement;
  return !active || active === document.body || active.tagName === 'MAIN';
}

export function focusMain(): void {
  const main = document.querySelector('main');
  if (!main) return;
  const stillFocusable = main.hasAttribute('tabindex');
  if (stillFocusable) {
    main.focus({ preventScroll: true });
    return;
  }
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

export function caretToEnd(input: HTMLInputElement): void {
  const end = input.value.length;
  if (input.selectionStart !== end || input.selectionEnd !== end) input.setSelectionRange(end, end);
}

let holds = 0;

export function holdAppUnder(overlay: HTMLElement | null): () => void {
  const before = document.activeElement;
  const root = document.getElementById('root');
  holds++;
  root?.setAttribute('inert', '');
  overlay?.focus({ preventScroll: !zoomedIn() });
  return () => {
    holds--;
    if (holds === 0) root?.removeAttribute('inert');
    if (before instanceof HTMLElement && before.isConnected) before.focus({ preventScroll: true });
    if (isFocusLost()) focusMain();
  };
}
