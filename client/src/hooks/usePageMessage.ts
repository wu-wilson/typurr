import { useState } from 'react';

import { giftCopy, NOTICE_COPY, unsavedCopy } from '../components/Notices/copy';

import { useGiftReveal } from './useGiftReveal';
import { useShownNotice } from './useShownNotice';
import { usePlayer } from '../store/player';
import { useUi } from '../store/ui';

import type { TestPhase } from './useTypingTest';

/** A message's one step: Open for a gift, Try again for a sign out that didn't finish or tests that didn't save, or Sign in. */
interface MessageStep {
  label: string;
  press: () => void;
  /** Its press leaves desktop's open menu open, as Sign in's does. */
  signIn?: boolean;
  /** It rests, as while what it sent again is on its way. */
  waiting?: boolean;
}

/** The one message a page shows. */
export interface PageMessage {
  /** Its React key, which stays while it's the same message, so it's never read out twice. */
  key: number | 'unsaved' | 'gifts' | null;
  title: string;
  body: string | null;
  step: MessageStep | null;
}

/**
 * Picks the message a page shows, since they take turns: a line the data layer raised, tests to save, then gifts waiting.
 * @param signInStep - Whether Sign in may be its step
 * @param phase - Where the test stands, on the typing screen: gifts show only before it starts, and nothing while it runs
 * @returns The message, or null for none, as while a failed change is left to its own control
 */
export function usePageMessage(signInStep: boolean, phase?: TestPhase): PageMessage | null {
  const changesInPlace = useUi((state) => state.changesInPlace);
  const openSignIn = useUi((state) => state.openSignIn);
  const retrySignOut = usePlayer((state) => state.retrySignOut);
  const unsaved = usePlayer((state) => state.unsaved.length);
  const resending = usePlayer((state) => state.resending);
  const resendUnsaved = usePlayer((state) => state.resendUnsaved);
  const openGift = useGiftReveal((state) => state.start);
  // Gifts wait for the first cat, since before it there's no kibble in the header for them to land in.
  const gifts = usePlayer((state) => (state.auth === 'signedIn' && state.cats.length > 0 ? state.gifts.length : 0));
  // A change that fails in place raises its line only for its control to claim, so while one is on its way, a line about
  // a change shows only if one was up before it went. The store swaps that one for the change's own until the control
  // claims its own and the earlier one comes back, so meanwhile the newer line keeps the earlier one's key, and the line
  // never blinks out or is read again.
  const failed = usePlayer((state) => (state.notice?.kind === 'changeFailed' ? state.notice.id : null));
  const claimable = failed !== null && changesInPlace > 0;
  const [failedBefore, setFailedBefore] = useState(failed);
  if (!claimable && failedBefore !== failed) setFailedBefore(failed);
  const notice = useShownNotice(phase === 'running' || (claimable && failedBefore === null));

  if (notice) {
    const key = claimable ? failedBefore : notice.id;
    let step: MessageStep | null = null;
    if (notice.kind === 'sessionEnded' && signInStep) step = { label: 'Sign in', press: openSignIn, signIn: true };
    if (notice.kind === 'signOutFailed') step = { label: notice.retrying ? 'Signing out' : 'Try again', press: () => void retrySignOut(), waiting: notice.retrying };
    return { key, ...NOTICE_COPY[notice.kind], step };
  }
  if (unsaved > 0 && phase !== 'running') {
    return { key: 'unsaved', ...unsavedCopy(unsaved), step: { label: resending ? 'Saving' : 'Try again', press: () => void resendUnsaved(), waiting: resending } };
  }
  if (gifts === 0 || (phase && phase !== 'ready')) return null;
  return { key: 'gifts', ...giftCopy(gifts), step: { label: 'Open', press: openGift } };
}
