import { useState } from 'react';
import { matchPath, useLocation } from 'react-router';

import { CHALLENGE_PATH } from '../components/common/places';
import { giftCopy, newsCopy, NOTICE_COPY, unsavedCopy } from '../components/Notices/copy';

import { useNextNews } from './useChallengeNews';
import { useGiftReveal } from './useGiftReveal';
import { useShownNotice } from './useShownNotice';
import { unsavedHere, usePlayer } from '../store/player';
import { useUi } from '../store/ui';

import type { TestPhase } from './useTypingTest';

const PAGES_WITH_NEWS = [CHALLENGE_PATH, '/challenges'];

interface MessagePress {
  label: string;
  press: () => void;
  signIn?: boolean;
  waiting?: boolean;
}

interface MessageLink {
  label: string;
  to: string;
  waiting?: never;
}

export type MessageStep = MessagePress | MessageLink;

export interface PageMessage {
  key: string | number | null;
  title: React.ReactNode;
  body: string | null;
  step: MessageStep | null;
  readOnce?: boolean;
}

export function usePageMessage(signInStep: boolean, phase?: TestPhase, toldId: string | null = null): PageMessage | null {
  const changesInPlace = useUi((state) => state.changesInPlace);
  const openSignIn = useUi((state) => state.openSignIn);
  const retrySignOut = usePlayer((state) => state.retrySignOut);
  const unsaved = usePlayer((state) => unsavedHere(state).length);
  const resending = usePlayer((state) => state.resending);
  const resendUnsaved = usePlayer((state) => state.resendUnsaved);
  const { pathname } = useLocation();
  const pageTellsNews = PAGES_WITH_NEWS.some((path) => matchPath(path, pathname));
  const news = useNextNews(toldId);
  const openGift = useGiftReveal((state) => state.start);
  const gifts = usePlayer((state) => (state.auth === 'signedIn' && state.cats.length > 0 ? state.gifts.length : 0));
  const failed = usePlayer((state) => (state.notice?.kind === 'changeFailed' ? state.notice.id : null));
  const claimable = failed !== null && changesInPlace > 0;
  const [lineBeforeChange, setLineBeforeChange] = useState(failed);
  if (!claimable && lineBeforeChange !== failed) setLineBeforeChange(failed);
  const notice = useShownNotice(phase === 'running' || (claimable && lineBeforeChange === null));

  if (notice) {
    const key = claimable ? lineBeforeChange : notice.id;
    let step: MessagePress | null = null;
    if (notice.kind === 'sessionEnded' && signInStep) step = { label: 'Sign in', press: openSignIn, signIn: true };
    if (notice.kind === 'signOutFailed') step = { label: notice.retrying ? 'Signing out' : 'Try again', press: () => void retrySignOut(), waiting: notice.retrying };
    return { key, ...NOTICE_COPY[notice.kind], step };
  }
  if (unsaved > 0 && phase !== 'running') {
    return { key: 'unsaved', ...unsavedCopy(unsaved), step: { label: resending ? 'Saving' : 'Try again', press: () => void resendUnsaved(), waiting: resending } };
  }
  if (phase && phase !== 'ready') return null;
  if (news && !pageTellsNews) {
    return { key: news.id, ...newsCopy(news), step: { label: news.kind === 'finished' ? 'See who won' : 'Start', to: `/c/${news.id}` }, readOnce: true };
  }
  if (gifts === 0) return null;
  return { key: 'gifts', ...giftCopy(gifts), step: { label: 'Open', press: openGift } };
}
