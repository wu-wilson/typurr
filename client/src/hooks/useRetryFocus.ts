import { useEffect, useRef } from 'react';

import { isFocusLost } from '../lib/focus';

import type { RefObject } from 'react';

/**
 * Keeps focus from falling to the page when a retry takes a line's button away.
 * @param retrying - Whether the line's retry is on its way
 * @param targetRef - Where focus goes, like the results' heading
 */
export function useRetryFocus(retrying: boolean, targetRef: RefObject<HTMLElement | null>): void {
  const wasRetrying = useRef(retrying);

  // As a retry ends, with the line gone after it worked or no step left to offer, like a save the server refused, focus
  // moves somewhere that stays, unless the player already put it somewhere else.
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
