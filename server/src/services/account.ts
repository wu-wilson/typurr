import { loadOwnedCats, toOwnedCat } from './cats';
import { loadChallengeRecords } from './challengeLists';
import { query, snapshot } from './db';
import { loadReceivedGifts } from './gifts';
import { countKibble, loadAccount } from './users';

import type { OwnedCat } from './cats';
import type { ChallengeRecord } from './challengeLists';
import type { GiftRecord } from './gifts';
import type { Account } from './users';
import type { TestKind } from '../schemas/testInput';

interface TestRecord extends TestKind {
  clientId: string;
  wordList: string;
  catId: string | null;
  finishedAt: Date;
  durationMs: number;
  correctChars: number;
  incorrectChars: number;
  extraChars: number;
  missedChars: number;
  consistency: number;
  keyCounts: Record<string, [number, number]>;
  wpm: number;
  raw: number;
  accuracy: number;
  earnDate: string | null;
  earnSlot: number | null;
  best: boolean;
}

interface AccountFile {
  format: 'typurr';
  version: 1;
  account: Omit<Account, 'worn' | 'profile' | 'settings'>;
  tests: TestRecord[];
  cats: OwnedCat[];
  kibble: number;
  worn: string | null;
  profile: string | null;
  seats: string[];
  settings: Record<string, unknown>;
  gifts: GiftRecord[];
  challenges: ChallengeRecord[];
}

const ACCOUNT_DELETE_LOCK = 1;

export async function exportAccount(userId: number): Promise<AccountFile> {
  return snapshot(async () => {
    const { worn, profile, settings, ...account } = await loadAccount(userId);
    const cats = await loadOwnedCats(userId);
    const { rows: tests } = await query<TestRecord>(
      `SELECT client_id AS "clientId", mode, length, punctuation, numbers, word_list AS "wordList", cat_id AS "catId",
              finished_at AS "finishedAt", duration_ms AS "durationMs", correct_chars AS "correctChars",
              incorrect_chars AS "incorrectChars", extra_chars AS "extraChars", missed_chars AS "missedChars",
              consistency, key_counts AS "keyCounts", wpm, raw_wpm AS raw, accuracy, earn_date AS "earnDate",
              earn_slot AS "earnSlot", was_best AS best
         FROM tests WHERE user_id = $1
        ORDER BY finished_at, client_id`,
      [userId],
    );

    return {
      format: 'typurr',
      version: 1,
      account,
      tests,
      cats: cats.map(toOwnedCat),
      kibble: await countKibble(userId),
      worn,
      profile,
      seats: cats
        .flatMap((cat) => (cat.out_slot === null ? [] : [{ id: cat.cat_id, seat: cat.out_slot }]))
        .sort((a, b) => a.seat - b.seat)
        .map((cat) => cat.id),
      settings,
      gifts: await loadReceivedGifts(userId),
      challenges: await loadChallengeRecords(userId),
    };
  });
}

export async function deleteAccount(userId: number): Promise<void> {
  await query('DELETE FROM users USING pg_advisory_xact_lock($2) WHERE id = $1', [userId, ACCOUNT_DELETE_LOCK]);
}
