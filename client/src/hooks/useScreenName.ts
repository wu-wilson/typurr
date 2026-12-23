import { useEffect } from 'react';

/** The site's name: the browser tab's title on every screen, and Type's name when a screen change is read aloud. */
const SITE_NAME = 'Typurr';

/** The name of the screen on show. */
let current = SITE_NAME;

/**
 * Names the screen on show, so a screen change can read it aloud. The tab's title stays the site's name throughout.
 * @param name - The screen's name, like Cafe, or null for Type, named by the site name alone
 */
export function useScreenName(name: string | null): void {
  useEffect(() => {
    current = name ?? SITE_NAME;
  }, [name]);
}

/**
 * The name of the screen on show.
 * @returns The name the screen on show set, or the site's name
 */
export function screenName(): string {
  return current;
}
