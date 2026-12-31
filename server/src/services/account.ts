import { loadOwnedCats, toOwnedCat } from './cats';
import { loadChallengeRecords } from './challengeLists';
import { query, snapshot } from './db';
import { loadReceivedGifts } from './gifts';
import { countKibble, loadAccount } from './users';

import type { OwnedCat } from './cats';
import type { ChallengeRecord } from './challengeLists';
import type { GiftRecord } from './gifts';
import type { Mode } from '../constants';

interface TestRecord {
  clientId: string;
  mode: Mode;
  length: number;
  punctuation: boolean;
  numbers: boolean;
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
  account: { sub: string; name: string | null; email: string; chosenName: string | null; timeZone: string; createdAt: string };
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

export async function exportAccount(userId: number): Promise<AccountFile> {
  return snapshot(async () => {
    const account = await loadAccount(userId);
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
      account: {
        sub: account.sub,
        name: account.name,
        email: account.email,
        chosenName: account.chosenName,
        timeZone: account.timeZone,
        createdAt: account.createdAt,
      },
      tests,
      cats: cats.map(toOwnedCat),
      kibble: await countKibble(userId),
      worn: account.worn,
      profile: account.profile,
      seats: cats
        .flatMap((cat) => (cat.out_slot === null ? [] : [{ id: cat.cat_id, seat: cat.out_slot }]))
        .sort((a, b) => a.seat - b.seat)
        .map((cat) => cat.id),
      settings: account.settings,
      gifts: await loadReceivedGifts(userId),
      challenges: await loadChallengeRecords(userId),
    };
  });
}

export async function deleteAccount(userId: number): Promise<void> {
  await query(
    `WITH account AS (SELECT id FROM users WHERE id = $1 FOR UPDATE),
          locked AS (SELECT id FROM challenges
                      WHERE EXISTS (SELECT 1 FROM account) AND (challenger_id = $1 OR opponent_id = $1)
                      ORDER BY id FOR UPDATE)
     DELETE FROM users WHERE id = $1 AND (SELECT count(*) FROM locked) >= 0`,
    [userId],
  );
}
