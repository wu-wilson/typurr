import React from 'react';

import { FriendName } from '../Challenge/FriendName';

import type { ChallengeNews } from '../../types/challenge';
import type { NoticeKind } from '../../types/notice';

export const CHANGE_FAILED = "That change didn't save, so it's back the way it was.";

export const NOTICE_COPY: Record<NoticeKind, { title: string; body: string | null }> = {
  sessionEnded: { title: 'You were signed out.', body: null },
  accountSwitched: { title: "You're signed in to another account now.", body: 'Anything you just did here may not have saved.' },
  accountGone: { title: 'Your account is gone.', body: "Everything's deleted, for good." },
  signOutFailed: { title: "Signing out didn't finish.", body: 'This browser may still be signed in.' },
  changeFailed: { title: CHANGE_FAILED, body: null },
};

export const GIFT_FAILED = { title: "The gift didn't open.", body: "It's still yours." } as const;

export function unsavedCopy(count: number): { title: string; body: null } {
  return { title: `${count === 1 ? 'An earlier test' : `${count} earlier tests`} didn't save.`, body: null };
}

export function newsCopy({ kind, name }: ChallengeNews): { title: React.ReactNode; body: null } {
  const title = (
    <>
      <FriendName name={name} /> {kind === 'finished' ? 'finished your challenge.' : 'wants a rematch.'}
    </>
  );
  return { title, body: null };
}

export function giftCopy(count: number): { title: string; body: string | null } {
  if (count === 1) return { title: 'A gift is waiting.', body: '(Someone thinks you type nicely.)' };
  return { title: `${count} gifts are waiting.`, body: null };
}
