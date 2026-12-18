import React from 'react';

import { LiveRegion } from './LiveRegion';
import { Message } from './Message';

import { useAfterDelay } from '../../hooks/useAfterDelay';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { usePlayer } from '../../store/player';

/** The button's width when it doesn't fill its row, in px, Google's own large button's. */
const NATURAL_WIDTH = 220;

/** How long (ms) a sign in may wait on Google before one line explains the most common snag. */
const SLOW_MS = 10_000;

/** Result of {@link useSignInLines}. */
interface UseSignInLinesResult {
  /** Sign in didn't finish, or after 10 seconds of waiting, where Google's window may be. */
  line: React.ReactNode;
  /** Cancel, while Google's window is open. */
  cancel: React.ReactNode;
}

/**
 * What a sign in says around Continue with Google, which `GoogleButton` places unless the page places it itself.
 * @returns The line and Cancel, each nothing while it has nothing to say
 */
export function useSignInLines(): UseSignInLinesResult {
  const status = usePlayer((state) => state.signInStatus);
  const cancelSignIn = usePlayer((state) => state.cancelSignIn);
  const phone = useBreakpoint() === 'phone';
  const slow = useAfterDelay(status === 'waiting', SLOW_MS);
  let line: React.ReactNode = null;
  if (status === 'failed') line = <Message title="Sign in didn't finish.">Nothing changed. Try again when you're ready.</Message>;
  else if (slow) line = <p className="text-small text-ink-3">Still waiting after 10 seconds? The Google {phone ? 'tab' : 'window'} may be behind this one.</p>;
  const cancel = status === 'waiting' && (
    <button type="button" onClick={cancelSignIn} className="lnk tap relative text-[14px]">
      Cancel
    </button>
  );
  return { line, cancel };
}

interface GoogleButtonProps {
  /** Fills its row's width. */
  full?: boolean;
  /** Leaves its line and Cancel to the page, which places them from `useSignInLines`. */
  bare?: boolean;
}

/**
 * Continue with Google, which opens Google's sign in in a window of its own, drawn as Google's own button.
 * @param props - Whether it fills its row, and whether it leaves its line and Cancel to the page
 * @returns The button with every sign in state around it. A press fades it to Waiting for Google, which can't be pressed
 *   twice, with Cancel under it and one line after 10 seconds, and Sign in didn't finish shows above it, unless it's
 *   bare
 */
export const GoogleButton: React.FC<GoogleButtonProps> = ({ full = false, bare = false }) => {
  const status = usePlayer((state) => state.signInStatus);
  const signIn = usePlayer((state) => state.signIn);
  const { line, cancel } = useSignInLines();
  const waiting = status === 'waiting' || status === 'signingIn';
  let label = 'Continue with Google';
  if (status === 'waiting') label = 'Waiting for Google';
  else if (status === 'signingIn') label = 'Signing in';

  return (
    <div className={`flex flex-col text-left ${full ? 'w-full' : 'self-start'}`}>
      <LiveRegion>{!bare && status === 'failed' && <div className="mb-3">{line}</div>}</LiveRegion>
      {/* One button through every state, so the one pressed is the one that waits and keeps focus. */}
      <button
        type="button"
        onClick={waiting ? undefined : signIn}
        aria-disabled={waiting || undefined}
        style={full ? undefined : { width: NATURAL_WIDTH }}
        className={`gbtn tap relative ${full ? 'w-full' : ''} ${waiting ? 'gbtn-wait' : ''}`}
      >
        <i className={`gbtn-g ${waiting ? 'opacity-[0.38]' : ''}`} aria-hidden="true" />
        <span className="flex-1 text-center">{label}</span>
      </button>
      <LiveRegion>{!bare && status === 'waiting' && line && <div className="mt-3">{line}</div>}</LiveRegion>
      {!bare && cancel && <div className="mt-3 flex">{cancel}</div>}
    </div>
  );
};
