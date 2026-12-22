import { useEffect } from 'react';

import { focusMain, isFocusLost } from '../lib/focus';

import type { RefObject } from 'react';

/** How many overlays hold the app inert now: a reveal, and a phone's sheet while it's open. */
let holds = 0;

/**
 * Makes the app inert under an overlay rendered outside its root, and moves focus into the overlay.
 * @param overlay - The overlay, which takes focus
 * @returns Lets go of this hold, giving focus back where it was, or to the page's `main` when that has gone or can't
 *   take it. The app comes back once every overlay holding it has let go, so a sheet closing under the reveal, as a
 *   sign in that opens the boxes does, leaves the reveal holding it
 */
export function holdAppUnder(overlay: HTMLElement | null): () => void {
  const before = document.activeElement;
  const root = document.getElementById('root');
  holds++;
  // An inert app holds the page still too (index.css).
  root?.setAttribute('inert', '');
  overlay?.focus({ preventScroll: true });
  return () => {
    holds--;
    if (holds === 0) root?.removeAttribute('inert');
    if (before instanceof HTMLElement && before.isConnected) before.focus({ preventScroll: true });
    if (isFocusLost()) focusMain();
  };
}

/**
 * Makes an element the only modal, with the rest of the app inert so focus and clicks stay inside.
 * @param ref - The dialog, rendered outside the app's root, which takes focus as it opens and gives it back as it closes
 */
export function useModal(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => holdAppUnder(ref.current), [ref]);
}
