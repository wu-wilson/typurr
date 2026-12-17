import React, { useLayoutEffect, useRef, useState } from 'react';

import { LiveRegion } from './LiveRegion';
import { Message } from './Message';

import { useAfterDelay } from '../../hooks/useAfterDelay';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useElementWidth } from '../../hooks/useElementWidth';
import { useGoogleButton } from '../../hooks/useGoogleButton';
import { useSlowLoad } from '../../hooks/useSlowLoad';
import { usePlayer } from '../../store/player';

import { isFocusLost } from '../../lib/focus';
import { isSignInAvailable } from '../../lib/google';

/** The width Google's button draws at when it doesn't fill its row, in px. */
const NATURAL_WIDTH = 220;

/** How long (ms) a sign in may wait on Google before one line explains the most common snag. */
const SLOW_MS = 10_000;

/** How long (ms) Google's iframe may take to paint its button once sized, which on a first visit waits for its font. */
const PAINT_MS = 400;

interface GoogleLookProps {
  /** Continue with Google, or what it's waiting on. */
  label: string;
  full: boolean;
  /** Retries Google's script once it couldn't be reached. Without it the button can't be pressed, and keeps focus. */
  onClick?: () => void;
  /** Waiting, faded in Google's own disabled style. */
  faded: boolean;
  /** Sits over the place Google's button is drawn in, so nothing moves as Google's button takes over. */
  cover: boolean;
  ref: React.Ref<HTMLButtonElement>;
}

/**
 * Google's button as Typurr draws it, for the moments Google's own can't show: on its way, waiting, or unreachable.
 * @param props - The label, whether it fills its row, its retry, whether it's faded or covers Google's button, and its ref
 * @returns A copy close enough to Google's own that one takes the other's place unseen
 */
const GoogleLook: React.FC<GoogleLookProps> = ({ label, full, onClick, faded, cover, ref }) => (
  <button
    ref={ref}
    type="button"
    onClick={onClick}
    aria-disabled={onClick ? undefined : true}
    // Google's button is NATURAL_WIDTH wide unless it fills its row.
    style={full ? undefined : { width: NATURAL_WIDTH }}
    className={`gbtn ${full ? 'w-full' : ''} ${faded ? 'gbtn-wait' : ''} ${cover ? 'absolute left-0 top-0' : onClick ? 'tap relative' : ''}`}
  >
    <i className={`gbtn-g ${faded ? 'opacity-[0.38]' : ''}`} aria-hidden="true" />
    <span className="flex-1 text-center">{label}</span>
  </button>
);

/** Result of {@link useSignInLines}. */
interface UseSignInLinesResult {
  /** Sign in didn't finish, or after 10 seconds of waiting, where Google's window may be. */
  line: React.ReactNode;
  /** Cancel, while Google's window is open. */
  cancel: React.ReactNode;
}

/**
 * What a sign in says around Google's button, which `GoogleButton` places unless the page places it itself.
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
 * Google's own Continue with Google button, drawn by Google since only its button issues an ID token.
 * @param props - Whether it fills its row, and whether it leaves its line and Cancel to the page
 * @returns The button with every sign in state around it, or nothing when this build can't sign in. A copy holds its
 *   place until it shows, fading to Waiting for Google after a second and retrying Google's script in place when it
 *   can't be reached. A press fades it to Waiting for Google, which can't be pressed twice, with Cancel under it and one
 *   line after 10 seconds, and Sign in didn't finish shows above it, unless it's bare
 */
export const GoogleButton: React.FC<GoogleButtonProps> = ({ full = false, bare = false }) => {
  const status = usePlayer((state) => state.signInStatus);
  const { line, cancel } = useSignInLines();
  const rowRef = useRef<HTMLDivElement>(null);
  const rowWidth = useElementWidth(rowRef);
  const { hostRef, rendered, retry } = useGoogleButton(full ? rowWidth : NATURAL_WIDTH);
  // Whether Continue with Google has retried Google's script, so the button pressed waits in place, keeping focus.
  const [retried, setRetried] = useState(false);
  const loadSlow = useSlowLoad(rendered === null);
  // Google's button on its way after a second, or after a retry, while the look waits over its place.
  const loading = rendered === null && (retried || loadSlow);
  const waiting = status === 'waiting' || status === 'signingIn';
  // Google's iframe paints its button a moment after Google sizes it, so the copy stays over it until it has.
  const painted = useAfterDelay(rendered === true, PAINT_MS);
  const covered = rendered !== false && !painted;
  const lookRef = useRef<HTMLButtonElement>(null);
  // Whether the look has held focus since it showed, from Google's button as its press hid it, a retry pressed or the
  // player, so focus goes on to Google's button once it's back.
  const holding = useRef(false);
  const unreachable = !waiting && rendered === false;
  // One button for every look, so the one pressed is the one that waits and keeps focus. Until Google's own button
  // shows, it stands in its place as Google's resting button, which nothing presses.
  let look: string | null = null;
  if (status === 'waiting' || loading) look = 'Waiting for Google';
  else if (status === 'signingIn') look = 'Signing in';
  else if (unreachable || covered) look = 'Continue with Google';
  const showsLook = look !== null;

  // The look and Google's button take each other's place, so focus passes between them: from Google's button as its
  // press hides it, and back once it shows again, as when the sign in is cancelled, unless the player moved it since. A
  // layout effect, so Google's button still holds focus as it hides.
  useLayoutEffect(() => {
    if (showsLook) {
      if (!hostRef.current?.contains(document.activeElement)) return;
      holding.current = true;
      lookRef.current?.focus();
    } else if (holding.current) {
      holding.current = false;
      if (isFocusLost()) hostRef.current?.querySelector('iframe')?.focus();
    }
  }, [showsLook, hostRef]);

  if (!isSignInAvailable()) return null;
  const handleRetry = (): void => {
    holding.current = true;
    setRetried(true);
    retry();
  };
  const handleFocus = (event: React.FocusEvent): void => {
    if (event.target === lookRef.current) holding.current = true;
  };

  return (
    <div ref={rowRef} onFocus={handleFocus} className={`flex flex-col text-left ${full ? 'w-full' : 'self-start'}`}>
      <LiveRegion>{!bare && status === 'failed' && <div className="mb-3">{line}</div>}</LiveRegion>
      {/* Google's button keeps its place while Google draws it, under the look, and out of reach until it shows. */}
      <div className="relative flex flex-col">
        <div ref={hostRef} inert={covered} className={`gsi-host ${waiting || rendered === false ? 'hidden' : 'min-h-11'}`} />
        {look && (
          <GoogleLook ref={lookRef} label={look} full={full} onClick={unreachable ? handleRetry : undefined} faded={waiting || loading} cover={covered} />
        )}
      </div>
      <LiveRegion>{!bare && status === 'waiting' && line && <div className="mt-3">{line}</div>}</LiveRegion>
      {!bare && cancel && <div className="mt-3 flex">{cancel}</div>}
    </div>
  );
};
