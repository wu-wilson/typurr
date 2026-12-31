import { loadOwnedCats, toOwnedCat } from './cats';
import { loadChallengeNews } from './challengeLists';
import { query, snapshot } from './db';
import { loadUnclaimedGifts } from './gifts';
import { earnsLeftToday } from './tests';
import { countKibble, loadAccount } from './users';

import { shownName } from '../lib/shownName';

import { STARTER_BOXES } from '../constants';

import type { OwnedCat } from './cats';
import type { ChallengeNews } from './challengeLists';
import type { Gift } from './gifts';
import type { Account } from './users';
import type { Mode } from '../constants';

interface Best {
  mode: Mode;
  length: number;
  punctuation: boolean;
  numbers: boolean;
  wpm: number;
}

interface Me extends Omit<Account, 'chosenName' | 'timeZone' | 'createdAt'>, ChallengeNews {
  challengeName: string | null;
  kibble: number;
  cats: OwnedCat[];
  startersLeft: number;
  earnsLeftToday: number;
  bests: Best[];
  testCount: number;
  timeTypedMs: number;
  gifts: Gift[];
}

export async function getMe(userId: number): Promise<Me> {
  return snapshot(async () => {
    const { chosenName, timeZone, createdAt, ...account } = await loadAccount(userId);
    const cats = await loadOwnedCats(userId);
    const { rows: combos } = await query<{
      mode: Mode;
      length: number;
      punctuation: boolean;
      numbers: boolean;
      wpm: number;
      tests: number;
      typed_ms: number;
    }>(
      `SELECT mode, length, punctuation, numbers, max(wpm) AS wpm, count(*) AS tests, sum(duration_ms) AS typed_ms
         FROM tests WHERE user_id = $1
        GROUP BY mode, length, punctuation, numbers`,
      [userId],
    );
    return {
      ...account,
      challengeName: shownName(chosenName, account.name),
      kibble: await countKibble(userId),
      cats: cats.map(toOwnedCat),
      startersLeft: STARTER_BOXES.length - cats.filter((cat) => cat.starter_slot !== null).length,
      earnsLeftToday: await earnsLeftToday(userId),
      bests: combos.map(({ mode, length, punctuation, numbers, wpm }) => ({ mode, length, punctuation, numbers, wpm })),
      testCount: combos.reduce((sum, combo) => sum + combo.tests, 0),
      timeTypedMs: combos.reduce((sum, combo) => sum + combo.typed_ms, 0),
      gifts: await loadUnclaimedGifts(userId),
      ...(await loadChallengeNews(userId)),
    };
  });
}
