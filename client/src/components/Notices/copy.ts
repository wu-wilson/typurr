import type { NoticeData } from '../../types/notice';

/** A line from the data layer, written out: what happened, what's safe, and at most one next step. */
interface NoticeCopy {
  title: string;
  /** What's safe, when the title doesn't already say it. */
  body: string | null;
  /** Red when something failed, ink when it's news. */
  tone: 'error' | 'news';
  /** The one next step, when there is one. */
  action: 'signIn' | null;
}

/** The line for a change to the coat, the picture, the seats or a setting that the server didn't take. */
export const CHANGE_FAILED = "That change didn't save, so it's back the way it was.";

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
 * Says what the account holds, for the welcome.
 * @param cats - Cats the account holds
 * @param kibble - Its balance
 * @returns The cats and kibble saved, or a promise to keep them before the first cat
 */
function saved(cats: number, kibble: number): string {
  if (cats === 0) return 'Your cats will be saved to your account.';
  if (kibble === 0) return `Your ${counted(cats, 'cat')} ${cats === 1 ? 'is' : 'are'} saved.`;
  return `Your ${counted(cats, 'cat')} and ${kibble} kibble are saved.`;
}

/**
 * Writes the line about gifts waiting, which offers to open the oldest.
 * @param count - Gifts waiting
 * @returns The copy
 */
export function giftCopy(count: number): Pick<NoticeCopy, 'title' | 'body'> {
  if (count === 1) return { title: 'A gift is waiting.', body: '(Someone thinks you type nicely.)' };
  return { title: `${count} gifts are waiting.`, body: null };
}

/**
 * Writes a line the data layer raised.
 * @param notice - The notice
 * @param signInStep - Whether Sign in may be its next step, false where sign in is unavailable or already on the page
 * @param held - The cats and kibble the account holds, which the welcome counts
 * @returns The copy, its tone and its step
 */
export function noticeCopy(notice: NoticeData, signInStep: boolean, held: { cats: number; kibble: number }): NoticeCopy {
  switch (notice.kind) {
    case 'sessionEnded':
      // It promises nothing about the account, which may have been deleted on another device.
      return { title: 'You were signed out.', body: null, tone: 'news', action: signInStep ? 'signIn' : null };
    case 'signedOut':
      return { title: 'Signed out.', body: 'Your cats are safe in your account for next time.', tone: 'news', action: null };
    case 'welcome':
      return {
        title: `${notice.name ? `You're in, ${notice.name}.` : "You're in."} ${saved(held.cats, held.kibble)}`,
        body: "They'll be here on any device you sign in on.",
        tone: 'news',
        action: null,
      };
    case 'changeFailed':
      return { title: CHANGE_FAILED, body: null, tone: 'error', action: null };
  }
}
