import React from 'react';

import { UNSAVED_LINES } from './kibble';
import { Button } from '../common/Button';
import { Message } from '../common/Message';

import { useRetryFocus } from '../../hooks/useRetryFocus';
import { unsavedHere, usePlayer } from '../../store/player';
import { useUi } from '../../store/ui';

import type { UnsavedReason } from './kibble';

interface UnsavedLineProps {
  reason: UnsavedReason;
  retrying: boolean;
  onRetry: () => void;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}

export const UnsavedLine: React.FC<UnsavedLineProps> = ({ reason, retrying, onRetry, headingRef }) => {
  const openSignIn = useUi((state) => state.openSignIn);
  const othersSaved = usePlayer((state) => state.sub !== null && unsavedHere(state).length === 0);
  useRetryFocus(retrying, headingRef);
  const { title, body } = UNSAVED_LINES[reason];
  let action: React.ReactNode = null;
  if (reason === 'failed') {
    action = (
      <Button variant="secondary" size="sm" aria-disabled={retrying} onClick={onRetry}>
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
      {othersSaved && body}
    </Message>
  );
};
