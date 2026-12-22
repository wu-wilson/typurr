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
 * A count with its noun, like 1 cat or 3 cats.
 * @param count - How many
 * @param noun - The singular noun, which takes an s for any other count
 * @returns The count and the noun
 */
export function counted(count: number, noun: string): string {
  return `${count} ${count === 1 ? noun : `${noun}s`}`;
}

/**
 * Lists words the way a sentence does, like Miso and Soot, or 3 cats, 40 kibble and 12 tests.
 * @param items - The words, in order
 * @returns The list, or nothing for none
 */
export function listed(items: readonly string[]): string {
  return items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items.at(-1)}` : (items[0] ?? '');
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
