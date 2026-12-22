import { useEffect, useRef } from 'react';

import { isFocusLost } from '../lib/focus';

import type { RefObject } from 'react';

/**
 * Keeps focus from falling to the page when a retry takes a line's button away, or the end of sign in's wait its Cancel.
 * @param retrying - Whether the line's retry, or the wait on Google's window, is on its way
 * @param targetRef - Where focus goes, like the results' heading
 */
export function useRetryFocus(retrying: boolean, targetRef: RefObject<HTMLElement | null>): void {
  const wasRetrying = useRef(retrying);

  // As a retry ends and the line stays without its button, like a save the server refused or a session that ended,
  // focus moves somewhere that stays, unless the player already put it somewhere else.
  useEffect(() => {
    if (wasRetrying.current && !retrying && isFocusLost()) targetRef.current?.focus({ preventScroll: true });
    wasRetrying.current = retrying;
  }, [retrying, targetRef]);

  // Focus does the same when a line goes with its retry still on its way, as when the retry worked.
  useEffect(
    () => () => {
      if (wasRetrying.current && isFocusLost()) targetRef.current?.focus({ preventScroll: true });
    },
    [targetRef],
  );
}
