import { useEffect } from 'react';

import { focusMain, isFocusLost } from '../lib/focus';
import { zoomedIn } from '../lib/geometry';

import type { RefObject } from 'react';

let holds = 0;

export function holdAppUnder(overlay: HTMLElement | null): () => void {
  const before = document.activeElement;
  const root = document.getElementById('root');
  holds++;
  root?.setAttribute('inert', '');
  overlay?.focus({ preventScroll: !zoomedIn() });
  return () => {
    holds--;
    if (holds === 0) root?.removeAttribute('inert');
    if (before instanceof HTMLElement && before.isConnected) before.focus({ preventScroll: true });
    if (isFocusLost()) focusMain();
  };
}

export function useModal(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => holdAppUnder(ref.current), [ref]);
}
