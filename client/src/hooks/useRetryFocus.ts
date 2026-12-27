import { useEffect, useRef } from 'react';

import { isFocusLost } from '../lib/focus';

import type { RefObject } from 'react';

export function useRetryFocus(retrying: boolean, targetRef: RefObject<HTMLElement | null>): void {
  const wasRetrying = useRef(retrying);

  useEffect(() => {
    if (wasRetrying.current && !retrying && isFocusLost()) targetRef.current?.focus({ preventScroll: true });
    wasRetrying.current = retrying;
  }, [retrying, targetRef]);

  useEffect(
    () => () => {
      if (wasRetrying.current && isFocusLost()) targetRef.current?.focus({ preventScroll: true });
    },
    [targetRef],
  );
}
