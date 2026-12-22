import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation } from 'react-router';

import { screenName } from './useScreenName';

import { focusMain, isFocusLost } from '../lib/focus';

import type { RefObject } from 'react';

/** How long (ms) the announcer waits before reading a name, so its emptied state is rendered first. */
const ANNOUNCE_DELAY_MS = 100;

/**
 * On a route change, jumps to the top before paint, then moves focus to the screen's `main` and announces its name.
 * @param screen - The route's path once it shows, a name for a page that stands in for every route, or null until one
 *   shows, so the first screen, wherever the launch moved it, loads like any page
 * @returns A ref for the polite live region that reads the new screen's name
 */
export function useRouteChange(screen: string | null): RefObject<HTMLParagraphElement | null> {
  const { pathname } = useLocation();
  // The screen last shown, null until the first one shows.
  const lastScreen = useRef<string | null>(null);
  const regionRef = useRef<HTMLParagraphElement>(null);

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  // Called from the app shell, whose effects run after its screens', so the new screen has set its name and taken
  // focus by the time this runs. The first load is announced by the page itself.
  useEffect(() => {
    const region = regionRef.current;
    if (!region || screen === null || lastScreen.current === screen) return;
    const first = lastScreen.current === null;
    lastScreen.current = screen;
    if (first) return;
    // Focus the new screen placed keeps its place, like the test's input, or a cat's panel moving on to the next cat.
    if (isFocusLost()) focusMain();
    // Emptied now and refilled a beat later, so even a name the region already holds reads as new.
    region.textContent = '';
    const timer = window.setTimeout(() => {
      region.textContent = screenName();
    }, ANNOUNCE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [screen]);

  return regionRef;
}
