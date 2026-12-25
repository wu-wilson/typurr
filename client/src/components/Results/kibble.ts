import { fromAnotherAccount } from '../../hooks/useTestResult';

import { BOX_COST } from '../../constants/economy';

import type { TestResult } from '../../hooks/useTestResult';
import type { SavedTest } from '../../types/player';

/** Why a signed in test didn't save: it got no answer or an error, the server refused it, or the session ended first. */
export type UnsavedReason = 'failed' | 'refused' | 'signedOut';

/** What a result says where the kibble goes. */
export type KibbleNews =
  /** A guest's test, or one before the first cat once signed out: the starter boxes wait behind signing in. */
  | { kind: 'guest' }
  /** Before the first cat: the three starter boxes wait here. */
  | { kind: 'boxes' }
  /** The account hasn't answered yet, which a slow save says after a second, in the room of the line it should land as. */
  | { kind: 'saving'; likely: KibbleNews | null }
  /** The test didn't save. A failed save offers Try again, and says so while it tries. */
  | { kind: 'unsaved'; reason: UnsavedReason; retrying: boolean }
  /** The test saved: what it earned, and what's left for a new cat. */
  | {
      kind: 'kibble';
      /** The balance the meter fills toward a new cat, or null with every cat unlocked and no meter to fill. */
      kibble: number | null;
      /** What this test earned, in bold. */
      lead: string;
      /** What's left for a new cat. */
      toNext: string | null;
      /** Enough for a new cat, which offers the shop. */
      enough: boolean;
      /** The daily rule, once a test leaves none of the day's five to earn, and that a test with no kibble still counts. */
      rule: string | null;
    };

/** Each reason a test didn't save, in words: what happened, then what's safe. */
export const UNSAVED_LINES: Record<UnsavedReason, { title: string; body: string }> = {
  failed: { title: "This test didn't save.", body: 'Your other tests are safe.' },
  refused: { title: "That test didn't add up, so it wasn't saved.", body: 'Your other tests are safe.' },
  // An account deleted on another device ends its session too, so this promises nothing about the account.
  signedOut: { title: "You were signed out, so this test wasn't saved.", body: '' },
};

/**
 * Says why a signed in test didn't save, as its line puts it now.
 * @param status - How its save ended
 * @param signedIn - Whether an account is signed in now
 * @returns Refused for a test that didn't add up, signed out while nobody is signed in, and failed otherwise, since a
 *   test the session ended on can be sent again once signed back in
 */
export function unsavedReason(status: UnsavedReason, signedIn: boolean): UnsavedReason {
  if (status === 'refused') return 'refused';
  return signedIn ? 'failed' : 'signedOut';
}

/**
 * Works out the kibble line for a saved test.
 * @param saved - How the test saved
 * @param balance - The balance it shows, which the meter fills and what's left for a new cat counts from
 * @param catsLeft - Whether a cat is left to unlock, without which there's no next cat to save for
 * @returns What it earned and what's left for a new cat, or that it earned nothing, with the rule once the day's five
 *   are used
 */
function kibbleNews(saved: SavedTest, balance: number, catsLeft: boolean): KibbleNews {
  const enough = catsLeft && balance >= BOX_COST;
  const kibble = catsLeft ? balance : null;
  if (saved.earned === 0) {
    return {
      kind: 'kibble',
      kibble,
      lead: 'No kibble this time.',
      toNext: null,
      enough,
      // One tried again may have saved before the first cat, or the day before, so today can still have kibble to earn.
      rule: `${saved.earnsLeftToday === 0 ? "Kibble comes from your first five tests each day, so it's back tomorrow. " : ''}This test still counts in your stats.`,
    };
  }
  let toNext: string | null = null;
  if (catsLeft) toNext = enough ? 'Enough for a new cat.' : `${BOX_COST - balance} more for a new cat.`;
  return {
    kind: 'kibble',
    kibble,
    lead: `+${saved.earned} kibble.`,
    toNext,
    enough,
    // One tried again may have saved before others that used the day's five, so it isn't always the fifth.
    rule: saved.earnsLeftToday === 0 ? "Kibble comes from your first five tests each day. That's all five." : null,
  };
}

/**
 * Works out what a result says where the kibble goes.
 * @param result - The result
 * @param sub - The account signed in now, or null signed out
 * @param kibble - The balance of the account signed in now, as a gift opened from the results raises it
 * @param catsLeft - Whether the typist's account has a cat left to unlock, as it last showed once signed out
 * @param hasCat - Whether the account signed in now has unlocked a cat
 * @returns A guest's sign in, the server's answer once it lands, or why the test didn't save. Null for a guest's test
 *   once they've signed in, since it was never sent, for another account's test, and for a test before the first cat
 *   once its account has one
 */
export function resultNews(result: TestResult, sub: string | null, kibble: number, catsLeft: boolean, hasCat: boolean): KibbleNews | null {
  const { save } = result;
  const signedIn = sub !== null;
  if (result.sub === null) return signedIn ? null : { kind: 'guest' };
  if (fromAnotherAccount(result, sub)) return null;
  if (save.status === 'saving') {
    const { likely } = save;
    return { kind: 'saving', likely: resultNews({ ...result, save: { status: 'saved', saved: likely } }, sub, likely.kibble, catsLeft, hasCat) };
  }
  if (save.status === 'saved') {
    // Signed out, it counts from the balance the test left.
    if (!save.saved.beforeFirstCat) return kibbleNews(save.saved, signedIn ? kibble : save.saved.kibble, catsLeft);
    // A test before the first cat offers the boxes while its account has none, and signed out asks for a sign in.
    if (!signedIn) return { kind: 'guest' };
    return hasCat ? null : { kind: 'boxes' };
  }
  const reason = unsavedReason(save.status, signedIn);
  return { kind: 'unsaved', reason, retrying: reason === 'failed' && save.status === 'failed' && save.retrying };
}
