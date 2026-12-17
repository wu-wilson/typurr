import { useEffect } from 'react';

import { focusMain, isFocusLost } from '../lib/focus';

import type { RefObject } from 'react';

/** How many overlays hold the app inert now: the reveal, and a phone's sheet while it's open. */
let holds = 0;

/**
 * Makes the app inert under an overlay rendered outside its root, so focus and a screen reader stay in the overlay.
 * @returns Lets go of this hold. The app comes back once every overlay holding it has let go, so a sheet closing under
 *   the reveal, as a sign in that opens the boxes does, leaves the reveal holding it
 */
export function holdAppInert(): () => void {
  const root = document.getElementById('root');
  holds++;
  root?.setAttribute('inert', '');
  return () => {
    holds--;
    if (holds === 0) root?.removeAttribute('inert');
  };
}

/**
 * Makes an element the only modal, with the rest of the app inert so focus and clicks stay inside.
 * @param ref - The dialog, rendered outside the app's root, which takes focus as it opens
 */
export function useModal(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const before = document.activeElement;
    const release = holdAppInert();
    ref.current?.focus({ preventScroll: true });
    // Focus goes back where it was, or to the page's `main` when that has gone or can't take it.
    return () => {
      release();
      if (before instanceof HTMLElement && before.isConnected) before.focus({ preventScroll: true });
      if (isFocusLost()) focusMain();
    };
  }, [ref]);
}
