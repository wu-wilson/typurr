import { useState } from 'react';

import { giftCopy, NOTICE_COPY, unsavedCopy } from '../components/Notices/copy';

import { useGiftReveal } from './useGiftReveal';
import { useShownNotice } from './useShownNotice';
import { unsavedHere, usePlayer } from '../store/player';
import { useUi } from '../store/ui';

import type { TestPhase } from './useTypingTest';

interface MessageStep {
  label: string;
  press: () => void;
  signIn?: boolean;
  waiting?: boolean;
}

export interface PageMessage {
  key: number | 'unsaved' | 'gifts' | null;
  title: string;
  body: string | null;
  step: MessageStep | null;
}

export function usePageMessage(signInStep: boolean, phase?: TestPhase): PageMessage | null {
  const changesInPlace = useUi((state) => state.changesInPlace);
  const openSignIn = useUi((state) => state.openSignIn);
  const retrySignOut = usePlayer((state) => state.retrySignOut);
  const unsaved = usePlayer((state) => unsavedHere(state).length);
  const resending = usePlayer((state) => state.resending);
  const resendUnsaved = usePlayer((state) => state.resendUnsaved);
  const openGift = useGiftReveal((state) => state.start);
  const gifts = usePlayer((state) => (state.auth === 'signedIn' && state.cats.length > 0 ? state.gifts.length : 0));
  const failed = usePlayer((state) => (state.notice?.kind === 'changeFailed' ? state.notice.id : null));
  const claimable = failed !== null && changesInPlace > 0;
  const [lineBeforeChange, setLineBeforeChange] = useState(failed);
  if (!claimable && lineBeforeChange !== failed) setLineBeforeChange(failed);
  const notice = useShownNotice(phase === 'running' || (claimable && lineBeforeChange === null));

  if (notice) {
    const key = claimable ? lineBeforeChange : notice.id;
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
