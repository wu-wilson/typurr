import React from 'react';

import { Message } from './Message';

import { useAfterDelay } from '../../hooks/useAfterDelay';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { usePlayer } from '../../store/player';
import { useUi } from '../../store/ui';

const SLOW_MS = 10_000;

interface UseSignInLinesResult {
  line: React.ReactNode;
  cancel: React.ReactNode;
}

export function useSignInLines(onPage = true): UseSignInLinesResult {
  const status = usePlayer((state) => state.signInStatus);
  const cancelSignIn = usePlayer((state) => state.cancelSignIn);
  const phone = useBreakpoint() === 'phone';
  const menuOpen = useUi((state) => state.menuOpen);
  const slow = useAfterDelay(status === 'waiting', SLOW_MS);
  let line: React.ReactNode = null;
  if (status === 'failed') line = <Message title="Sign in didn't finish.">Nothing changed. Try again when you're ready.</Message>;
  else if (slow) line = <p className="text-pretty text-small text-ink-3">Still waiting after {SLOW_MS / 1000} seconds? The Google {phone ? 'tab' : 'window'} may be behind this one.</p>;
  const cancel = status === 'waiting' && (
    <button type="button" onClick={cancelSignIn} className="lnk tap relative text-[14px]">
      Cancel
    </button>
  );
  return { line: onPage && menuOpen ? null : line, cancel };
}

interface GoogleButtonProps {
  ref?: React.Ref<HTMLButtonElement>;
  className: string;
}

export const GoogleButton: React.FC<GoogleButtonProps> = ({ ref, className }) => {
  const status = usePlayer((state) => state.signInStatus);
  const signIn = usePlayer((state) => state.signIn);
  const waiting = status === 'waiting' || status === 'signingIn';
  let label = 'Continue with Google';
  if (status === 'waiting') label = 'Waiting for Google';
  else if (status === 'signingIn') label = 'Signing in';

  return (
    <button
      ref={ref}
      type="button"
      onClick={waiting ? undefined : signIn}
      aria-disabled={waiting}
      className={`gbtn tap relative ${waiting ? 'gbtn-wait' : ''} ${className}`}
    >
      <i className={`gbtn-g ${waiting ? 'opacity-[0.38]' : ''}`} aria-hidden="true" />
      <span className="flex-1 text-center">{label}</span>
    </button>
  );
};
