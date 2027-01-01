import { fromAnotherAccount } from '../../hooks/useTestResult';

import { BOX_COST } from '../../constants/economy';

import type { TestResult } from '../../hooks/useTestResult';
import type { SavedTest } from '../../types/player';

export type UnsavedReason = 'failed' | 'refused' | 'signedOut';

export type ResultNews =
  | { kind: 'guest' }
  | { kind: 'boxes' }
  | { kind: 'practice' }
  | { kind: 'saving'; likely: ResultNews | null }
  | { kind: 'unsaved'; reason: UnsavedReason; retrying: boolean }
  | {
      kind: 'kibble';
      meter: number | null;
      lead: string;
      toNext: string | null;
      enough: boolean;
      rule: string | null;
    };

export const PRACTICE_LINE = "Practice isn't saved.";

export const UNSAVED_LINES: Record<UnsavedReason, { title: string; body: string | null }> = {
  failed: { title: "This test didn't save.", body: 'Your other tests are safe.' },
  refused: { title: "That test didn't add up, so it wasn't saved.", body: 'Your other tests are safe.' },
  signedOut: { title: "You were signed out, so this test wasn't saved.", body: null },
};

function unsavedReason(status: UnsavedReason, signedIn: boolean): UnsavedReason {
  if (status === 'refused') return 'refused';
  return signedIn ? 'failed' : 'signedOut';
}

function kibbleNews(saved: SavedTest, balance: number, catsLeft: boolean): ResultNews {
  const enough = catsLeft && balance >= BOX_COST;
  const meter = catsLeft ? balance : null;
  if (saved.earned === 0) {
    return {
      kind: 'kibble',
      meter,
      lead: 'No kibble this time.',
      toNext: null,
      enough,
      rule: `${saved.earnsLeftToday === 0 ? "Kibble comes from your first five tests each day, so it's back tomorrow. " : ''}This test still counts in your stats.`,
    };
  }
  let toNext: string | null = null;
  if (catsLeft) toNext = enough ? 'Enough for a new cat.' : `${BOX_COST - balance} more for a new cat.`;
  return {
    kind: 'kibble',
    meter,
    lead: `+${saved.earned} kibble.`,
    toNext,
    enough,
    rule: saved.earnsLeftToday === 0 ? "Kibble comes from your first five tests each day. That's all five." : null,
  };
}

function savedNews(saved: SavedTest, balance: number, catsLeft: boolean, hasCat: boolean, signedIn: boolean): ResultNews | null {
  if (!saved.beforeFirstCat) return kibbleNews(saved, balance, catsLeft);
  if (!signedIn) return { kind: 'guest' };
  return hasCat ? null : { kind: 'boxes' };
}

export function resultNews(result: TestResult, sub: string | null, kibble: number, catsLeft: boolean, hasCat: boolean): ResultNews | null {
  const { save } = result;
  if (save.status === 'practice') return { kind: 'practice' };
  const signedIn = sub !== null;
  if (save.status === 'guest') return signedIn ? null : { kind: 'guest' };
  if (fromAnotherAccount(result, sub)) return null;
  if (save.status === 'saving') return { kind: 'saving', likely: savedNews(save.likely, save.likely.kibble, catsLeft, hasCat, signedIn) };
  if (save.status === 'saved') return savedNews(save.saved, signedIn ? kibble : save.saved.kibble, catsLeft, hasCat, signedIn);
  const reason = unsavedReason(save.status, signedIn);
  return { kind: 'unsaved', reason, retrying: reason === 'failed' && save.status === 'failed' && save.retrying };
}
