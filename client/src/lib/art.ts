/**
 * A file's URL in the app's art, carrying the art's hash, so a browser keeps it until the art changes.
 * @param path - The file under `/art/`, like `cats/loops/miso.png`
 * @returns Its URL
 */
export function art(path: string): string {
  return `/art/${path}?v=${__ART_VERSION__}`;
}
