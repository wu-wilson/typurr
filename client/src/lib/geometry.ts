/** A point on the screen, in CSS pixels. */
export interface ScreenPoint {
  x: number;
  y: number;
}

/**
 * The middle of an element on screen, like the cat a wipe starts from or the glyphs a gift's kibble flies between.
 * @param element - The element, or null, as before it mounts
 * @returns Its middle in CSS pixels, or null without an element
 */
export function middleOf(element: Element | null): ScreenPoint | null {
  if (!element) return null;
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}
