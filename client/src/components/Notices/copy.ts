import type { NoticeKind } from '../../types/notice';

/** The line for a change to the coat, the picture, the seats or a setting that the server didn't take. */
export const CHANGE_FAILED = "That change didn't save, so it's back the way it was.";

/** The words of each line the data layer raises. */
export const NOTICE_COPY: Record<NoticeKind, { title: string; body: string | null }> = {
  // It promises nothing about the account, which may have been deleted on another device.
  sessionEnded: { title: 'You were signed out.', body: null },
  // Only may, since the request can land with its answer lost.
  signOutFailed: { title: "Signing out didn't finish.", body: 'This browser may still be signed in.' },
  changeFailed: { title: CHANGE_FAILED, body: null },
};

/** The line for a gift that didn't open, on the gift's card. */
export const GIFT_FAILED = { title: "The gift didn't open.", body: "It's still yours." } as const;

/**
 * Writes the message about tests whose save failed after their result had gone, which offers to send them again.
 * @param count - Tests that didn't save
 * @returns The copy
 */
export function unsavedCopy(count: number): { title: string; body: null } {
  return { title: `${count === 1 ? 'An earlier test' : `${count} earlier tests`} didn't save.`, body: null };
}

/**
 * Writes the message about gifts waiting, which offers to open the oldest.
 * @param count - Gifts waiting
 * @returns The copy
 */
export function giftCopy(count: number): { title: string; body: string | null } {
  if (count === 1) return { title: 'A gift is waiting.', body: '(Someone thinks you type nicely.)' };
  return { title: `${count} gifts are waiting.`, body: null };
}
