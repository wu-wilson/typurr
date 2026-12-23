import React, { useRef } from 'react';

import { LiveRegion } from './LiveRegion';
import { Message } from './Message';

import { useAfterDelay } from '../../hooks/useAfterDelay';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useRetryFocus } from '../../hooks/useRetryFocus';
import { usePlayer } from '../../store/player';
import { useUi } from '../../store/ui';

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
 * @param onPage - Whether the page places it, whose line gives way to the open account menu's own
 * @returns The line and Cancel, each nothing while it has nothing to say
 */
export function useSignInLines(onPage = true): UseSignInLinesResult {
  const status = usePlayer((state) => state.signInStatus);
  const cancelSignIn = usePlayer((state) => state.cancelSignIn);
  const phone = useBreakpoint() === 'phone';
  const menuOpen = useUi((state) => state.menuOpen);
  const slow = useAfterDelay(status === 'waiting', SLOW_MS);
  let line: React.ReactNode = null;
  if (status === 'failed') line = <Message title="Sign in didn't finish.">Nothing changed. Try again when you're ready.</Message>;
  else if (slow) line = <p className="text-small text-ink-3">Still waiting after 10 seconds? The Google {phone ? 'tab' : 'window'} may be behind this one.</p>;
  const cancel = status === 'waiting' && (
    <button type="button" onClick={cancelSignIn} className="lnk tap relative text-[14px]">
      Cancel
    </button>
  );
  return { line: onPage && menuOpen ? null : line, cancel };
}

interface GoogleButtonProps {
  /** Fills its row's width, rather than taking the 220px of Google's own large button. */
  full?: boolean;
  /** Leaves its line and Cancel to the page, which places them from `useSignInLines`. */
  bare?: boolean;
}

/**
 * Continue with Google, which opens Google's sign in in a window of its own, drawn as Google's own button.
 * @param props - Whether it fills its row, and whether it leaves its line and Cancel to the page
 * @returns The button through every sign in state, with its line and Cancel around it unless it's bare
 */
export const GoogleButton: React.FC<GoogleButtonProps> = ({ full = false, bare = false }) => {
  const status = usePlayer((state) => state.signInStatus);
  const signIn = usePlayer((state) => state.signIn);
  const { line, cancel } = useSignInLines(bare);
  const buttonRef = useRef<HTMLButtonElement>(null);
  // Its own Cancel goes as the wait ends, so focus that fell with it goes to the button. Where the page places Cancel,
  // that focus goes to `main` (`useSignInFlow`).
  useRetryFocus(status === 'waiting' && !bare, buttonRef);
  const waiting = status === 'waiting' || status === 'signingIn';
  let label = 'Continue with Google';
  if (status === 'waiting') label = 'Waiting for Google';
  else if (status === 'signingIn') label = 'Signing in';

  return (
    <div className={`flex flex-col text-left ${full ? 'w-full' : 'self-start'}`}>
      <LiveRegion>{!bare && status === 'failed' && <div className="mb-3">{line}</div>}</LiveRegion>
      {/* One button through every state, so the one pressed is the one that waits and keeps focus. */}
      <button
        ref={buttonRef}
        type="button"
        onClick={waiting ? undefined : signIn}
        aria-disabled={waiting || undefined}
        className={`gbtn tap relative ${full ? 'w-full' : 'w-[220px]'} ${waiting ? 'gbtn-wait' : ''}`}
      >
        <i className={`gbtn-g ${waiting ? 'opacity-[0.38]' : ''}`} aria-hidden="true" />
        <span className="flex-1 text-center">{label}</span>
      </button>
      <LiveRegion>{!bare && status === 'waiting' && line && <div className="mt-3">{line}</div>}</LiveRegion>
      {/* Under a finger it keeps room below, so its 44px target stays clear of the account menu's Privacy and terms. */}
      {!bare && cancel && <div className="mt-3 flex max-md:pb-3.5 pointer-coarse:pb-3.5">{cancel}</div>}
    </div>
  );
};
