import { useLayoutEffect, useRef } from 'react';

import { useTouch } from './useTouch';

const DOUBLE_TAP_MS = 500;

export function useSecondPress(shown?: string | boolean): (event: React.MouseEvent) => boolean {
  const touch = useTouch();
  const swappedAt = useRef(0);

  useLayoutEffect(() => {
    swappedAt.current = performance.now();
  }, [shown]);

  return (event) => event.detail > 1 || (touch && event.timeStamp - swappedAt.current < DOUBLE_TAP_MS);
}
