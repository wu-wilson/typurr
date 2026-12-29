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
  return element.getBoundingClientRect().top - parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
}

export function zoomedIn(): boolean {
  return (window.visualViewport?.scale ?? 1) > 1.1;
}
