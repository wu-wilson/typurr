import type { SyntheticEvent } from 'react';

/**
 * A file's URL in the app's art, carrying the art's hash, so a browser keeps it until the art changes.
 * @param path - The file under `/art/`, like `cats/loops/miso.png`
 * @returns Its URL
 */
export function art(path: string): string {
  return `/art/${path}?v=${__ART_VERSION__}`;
}

/**
 * Hides an image that didn't load, as its `onError`, where the browser would draw a broken picture.
 * @param event - The image's error
 */
export function hideBroken(event: SyntheticEvent<HTMLImageElement>): void {
  // Not `visibility`, which would keep its name from a screen reader too.
  event.currentTarget.style.opacity = '0';
}
