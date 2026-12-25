import React from 'react';

import { UNSAVED_LINES } from './kibble';
import { Button } from '../common/Button';
import { Message } from '../common/Message';

import { useRetryFocus } from '../../hooks/useRetryFocus';
import { usePlayer } from '../../store/player';
import { useUi } from '../../store/ui';

import type { UnsavedReason } from './kibble';

interface UnsavedLineProps {
  reason: UnsavedReason;
  /** A retry is on its way, so Try again waits as a quiet label. */
  retrying: boolean;
  /** Sends the same test again. */
  onRetry: () => void;
  /** The results' heading, where focus goes when a retry takes Try again away. */
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}

/**
 * Where the kibble goes when a signed in test didn't save: what happened, what's safe, and at most one step.
 * @param props - Why it didn't save, whether a retry is on its way, what Try again does, and the results' heading
 * @returns The line, with Try again for a save that didn't land, Sign in for a session that ended, and no step for a
 *   refused test
 */
export const UnsavedLine: React.FC<UnsavedLineProps> = ({ reason, retrying, onRetry, headingRef }) => {
  const openSignIn = useUi((state) => state.openSignIn);
  const othersSaved = usePlayer((state) => state.unsaved.length === 0);
  useRetryFocus(retrying, headingRef);
  const { title, body } = UNSAVED_LINES[reason];
  let action: React.ReactNode = null;
  if (reason === 'failed') {
    // One button through the retry, quiet while it waits, so focus stays on it and a keyboard's next Enter can't start
    // the next test in its place.
    action = (
      <Button variant="secondary" size="sm" aria-disabled={retrying} onClick={retrying ? undefined : onRetry}>
        {retrying ? 'Saving' : 'Try again'}
      </Button>
    );
  } else if (reason === 'signedOut') {
    action = (
      <button type="button" data-sign-in onClick={openSignIn} className="lnk tap relative text-small">
        Sign in
      </button>
    );
  }

  return (
    <Message title={title} action={action}>
      {/* The page's message says when an earlier test didn't save either. */}
      {othersSaved && body}
    </Message>
  );
};
