export interface ScreenPoint {
  x: number;
  y: number;
}

export function middleOf(element: Element | null): ScreenPoint | null {
  if (!element) return null;
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

export function roomOver(element: Element): number {
  const clearOfHeader = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
  return element.getBoundingClientRect().top - clearOfHeader;
}
