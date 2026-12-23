import type { NoticeKind } from '../../types/notice';

/** The line for a change to the coat, the picture, the seats or a setting that the server didn't take. */
export const CHANGE_FAILED = "That change didn't save, so it's back the way it was.";

/** The words of each line the data layer raises. */
export const NOTICE_COPY: Record<NoticeKind, string> = {
  // It promises nothing about the account, which may have been deleted on another device.
  sessionEnded: 'You were signed out.',
  changeFailed: CHANGE_FAILED,
};

/** The line for a gift that didn't open, on the gift's card. */
export const GIFT_FAILED = { title: "The gift didn't open.", body: "It's still yours." } as const;

/**
 * Writes the message about gifts waiting, which offers to open the oldest.
 * @param count - Gifts waiting
 * @returns The copy
 */
export function giftCopy(count: number): { title: string; body: string | null } {
  if (count === 1) return { title: 'A gift is waiting.', body: '(Someone thinks you type nicely.)' };
  return { title: `${count} gifts are waiting.`, body: null };
}
