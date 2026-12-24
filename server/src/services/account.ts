import { loadOwnedCats, toOwnedCat } from './cats';
import { query, snapshot } from './db';
import { loadReceivedGifts } from './gifts';
import { countKibble, loadAccount } from './users';

import type { OwnedCat } from './cats';
import type { GiftRecord } from './gifts';

/** A saved test as the file holds it: what the browser sent, with the cat worn, the server's finish time and its results. */
interface TestRecord {
  clientId: string;
  mode: 'time' | 'words';
  length: number;
  punctuation: boolean;
  numbers: boolean;
  wordList: string;
  catId: string | null;
  finishedAt: string;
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

/** "Download my data": the account as a copy to keep, which nothing reads back in. */
interface AccountFile {
  format: 'typurr';
  version: 1;
  account: { sub: string; name: string | null; email: string; timeZone: string; createdAt: string };
  /** Oldest finished first. */
  tests: TestRecord[];
  cats: OwnedCat[];
  kibble: number;
  worn: string | null;
  profile: string | null;
  /** Cat ids in seat order. */
  seats: string[];
  settings: Record<string, unknown>;
  /** Its own gifts and those to everyone since it was made, oldest given first. */
  gifts: GiftRecord[];
}

/**
 * Build the account's file, read from one snapshot.
 * @param userId - The account
 * @returns Everything the account holds, or a thrown public 401 when it was deleted meanwhile
 */
export async function exportAccount(userId: number): Promise<AccountFile> {
  return snapshot(async () => {
    const account = await loadAccount(userId);
    const cats = await loadOwnedCats(userId);
    const { rows: tests } = await query<{
      client_id: string;
      mode: 'time' | 'words';
      length: number;
      punctuation: boolean;
      numbers: boolean;
      word_list: string;
      cat_id: string | null;
      finished_at: Date;
      duration_ms: number;
      correct_chars: number;
      incorrect_chars: number;
      extra_chars: number;
      missed_chars: number;
      consistency: number;
      key_counts: Record<string, [number, number]>;
      wpm: number;
      raw_wpm: number;
      accuracy: number;
      earn_date: string | null;
      earn_slot: number | null;
      was_best: boolean;
    }>(
      `SELECT client_id, mode, length, punctuation, numbers, word_list, cat_id, finished_at, duration_ms, correct_chars,
              incorrect_chars, extra_chars, missed_chars, consistency, key_counts, wpm, raw_wpm, accuracy, earn_date,
              earn_slot, was_best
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
        timeZone: account.timeZone,
        createdAt: account.createdAt,
      },
      tests: tests.map((test) => ({
        clientId: test.client_id,
        mode: test.mode,
        length: test.length,
        punctuation: test.punctuation,
        numbers: test.numbers,
        wordList: test.word_list,
        catId: test.cat_id,
        finishedAt: test.finished_at.toISOString(),
        durationMs: test.duration_ms,
        correctChars: test.correct_chars,
        incorrectChars: test.incorrect_chars,
        extraChars: test.extra_chars,
        missedChars: test.missed_chars,
        consistency: test.consistency,
        keyCounts: test.key_counts,
        wpm: test.wpm,
        raw: test.raw_wpm,
        accuracy: test.accuracy,
        earnDate: test.earn_date,
        earnSlot: test.earn_slot,
        best: test.was_best,
      })),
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
    };
  });
}

/**
 * Delete an account and everything under it: its sessions, cats, tests, own gifts and claims go with the row.
 * @param userId - The account
 * @returns Resolves once the account is gone, or was already
 */
export async function deleteAccount(userId: number): Promise<void> {
  await query('DELETE FROM users WHERE id = $1', [userId]);
}
