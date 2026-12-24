import { loadOwnedCats, toOwnedCat } from './cats';
import { query, snapshot } from './db';
import { loadUnclaimedGifts } from './gifts';
import { earnsLeftToday } from './tests';
import { countKibble, loadAccount } from './users';

import { STARTER_BOXES } from '../constants';

import type { OwnedCat } from './cats';
import type { Gift } from './gifts';
import type { Account } from './users';

/** The best wpm in one of the 28 combinations. */
interface Best {
  mode: 'time' | 'words';
  length: number;
  punctuation: boolean;
  numbers: boolean;
  wpm: number;
}

/** What `GET /api/me` answers: the account without its zone or `createdAt`, and everything the screens show from it. */
interface Me extends Omit<Account, 'timeZone' | 'createdAt'> {
  /** Counted from the account's tests, claimed gifts and shop cats. */
  kibble: number;
  /** Oldest met first. */
  cats: OwnedCat[];
  /** 3 less the starter boxes opened. */
  startersLeft: number;
  /** 0 to 5, on today in the account's zone. */
  earnsLeftToday: number;
  /** One per combination with a test. */
  bests: Best[];
  testCount: number;
  timeTypedMs: number;
  /** Unclaimed, oldest given first. */
  gifts: Gift[];
}

/**
 * Load the account, read from one snapshot so its numbers agree.
 * @param userId - The account
 * @returns The account, or a thrown public 401 when it was deleted meanwhile
 */
export async function getMe(userId: number): Promise<Me> {
  return snapshot(async () => {
    const { timeZone, createdAt, ...account } = await loadAccount(userId);
    const cats = await loadOwnedCats(userId);
    // Each combination's best, count and time typed, all from the stats index alone.
    const { rows: combos } = await query<{
      mode: 'time' | 'words';
      length: number;
      punctuation: boolean;
      numbers: boolean;
      wpm: number;
      tests: number;
      typed_ms: number;
    }>(
      `SELECT mode, length, punctuation, numbers, max(wpm) AS wpm, count(*) AS tests, sum(duration_ms) AS typed_ms
         FROM tests WHERE user_id = $1
        GROUP BY mode, length, punctuation, numbers
        ORDER BY mode, length, punctuation, numbers`,
      [userId],
    );
    return {
      ...account,
      kibble: await countKibble(userId),
      cats: cats.map(toOwnedCat),
      startersLeft: STARTER_BOXES.length - cats.filter((cat) => cat.starter_slot !== null).length,
      earnsLeftToday: await earnsLeftToday(userId),
      bests: combos.map(({ mode, length, punctuation, numbers, wpm }) => ({ mode, length, punctuation, numbers, wpm })),
      testCount: combos.reduce((sum, combo) => sum + combo.tests, 0),
      timeTypedMs: combos.reduce((sum, combo) => sum + combo.typed_ms, 0),
      gifts: await loadUnclaimedGifts(userId),
    };
  });
}
