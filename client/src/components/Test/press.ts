export function keepFocus(event: React.MouseEvent): void {
  event.preventDefault();
}

export function onceTapLands(action: () => void): number {
  return window.setTimeout(action);
}
