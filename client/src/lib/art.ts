import type { SyntheticEvent } from 'react';

export function art(path: string): string {
  return `/art/${path}?v=${__ART_VERSION__}`;
}

export function hideBroken(event: SyntheticEvent<HTMLImageElement>): void {
  event.currentTarget.style.opacity = '0';
}
