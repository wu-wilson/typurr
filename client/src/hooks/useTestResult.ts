import { useCallback, useEffect, useRef, useState } from 'react';

import { usePlayer } from '../store/player';

import { bestFor } from '../lib/bests';
import { testNumbers } from '../lib/typing';

import { KIBBLE_PER_TEST } from '../constants/economy';

import type { FinishedTest } from '../components/Test/engine';
import type { SpeedPoint } from '../components/Test/speed';
import type { TestNumbers } from '../lib/typing';
import type { PlayerState, SavedTest, SaveOutcome } from '../types/player';
import type { TestInput, TestKind } from '../types/test';

/** Where a finished test's save stands. */
type SaveState =
  /** On its way, with what it should save as, whose lines keep their room unseen so nothing moves as it lands. */
  | { status: 'saving'; likely: SavedTest }
  /** Saved to the account, or worked out for a guest, with what it earned. */
  | { status: 'saved'; saved: SavedTest }
  /** It didn't add up, so the server turned it away, or would have, and a retry can't help. */
  | { status: 'refused' }
  /** It got no answer, or an error. Try again sends the same test, which saves once. */
  | { status: 'failed'; retrying: boolean }
  /** The session ended while it was typed or before it saved. */
  | { status: 'signedOut' };

/** A finished test on the results screen. */
export interface TestResult {
  input: TestInput;
  /** Each second's speed and errors, for the chart. */
  points: SpeedPoint[];
  /** ISO time it finished, on this device's clock. */
  finishedAt: string;
  /** The account it was typed under, or null for a guest's, which nothing was sent for or kept. */
  sub: string | null;
  save: SaveState;
}

/** Result of {@link useTestResult}. */
interface UseTestResult {
  result: TestResult | null;
  /** Shows a finished test and saves it, given who started it (null for a guest), or returns false if nothing was typed. */
  show: (kind: TestKind, finished: FinishedTest, startedBy: string | null) => boolean;
  /** Sends a save that didn't land again, with the same test, so one whose answer was lost still saves once. */
  retry: () => void;
  /** Lets the result go, saved or not, for the next test. */
  clear: () => void;
}

/**
 * Reads how a result saved, once it has.
 * @param result - The result
 * @returns What it saved as and earned, or null while it saves and when it didn't
 */
export function savedOf(result: TestResult): SavedTest | null {
  return result.save.status === 'saved' ? result.save.saved : null;
}

/**
 * Reads whether a result was typed under another account than the one signed in now.
 * @param result - The result
 * @param sub - The account signed in now, or null signed out
 * @returns True once a different account is signed in, which then sees none of the typist's kibble, best or Try again,
 *   and false for a guest's result
 */
export function fromAnotherAccount(result: TestResult, sub: string | null): boolean {
  return result.sub !== null && sub !== null && result.sub !== sub;
}

/**
 * Reads a result's speed and accuracy.
 * @param result - The result
 * @returns wpm, raw and accuracy, each to two decimals: the server's once the test saves, as a duplicate's first result
 *   is, and the device's math until then or when it didn't save
 */
export function numbersOf(result: TestResult): TestNumbers {
  return savedOf(result)?.record ?? testNumbers(result.input);
}

/**
 * Works out what a test should save as, by the server's rules.
 * @param input - The finished test
 * @param account - The account as the test ended, or a guest's empty one
 * @returns The answer to expect, which a test on another device since can still change
 */
function likelySave(input: TestInput, { bests, cats, earnsLeftToday, kibble }: PlayerState): SavedTest {
  const numbers = testNumbers(input);
  const previousBest = bestFor(bests, input);
  const beforeFirstCat = cats.length === 0;
  const earned = beforeFirstCat || earnsLeftToday === 0 ? 0 : KIBBLE_PER_TEST;
  return {
    record: { ...numbers, best: previousBest !== null && numbers.wpm > previousBest },
    earned,
    beforeFirstCat,
    kibble: kibble + earned,
    earnsLeftToday: earned > 0 ? earnsLeftToday - 1 : earnsLeftToday,
    previousBest,
  };
}

/**
 * Turns the store's answer into the result's save state.
 * @param outcome - The store's answer, where a stale one means the session ended before it saved
 * @returns The save state
 */
function settled(outcome: SaveOutcome): SaveState {
  if (outcome.ok) return { status: 'saved', saved: outcome.saved };
  if (outcome.reason === 'refused') return { status: 'refused' };
  if (outcome.reason === 'stale') return { status: 'signedOut' };
  return { status: 'failed', retrying: false };
}

/**
 * Holds the results screen's test and saves each one as it finishes, to the account, or nowhere for a guest.
 * @returns The result showing, at once from the device's math until the server's answer follows, a way to show and save
 *   the next, a retry for a save that didn't land, and a way to clear it. A save that fails once its result has gone
 *   leaves its test with the store
 */
export function useTestResult(): UseTestResult {
  const saveTest = usePlayer((state) => state.saveTest);
  const keepUnsaved = usePlayer((state) => state.keepUnsaved);
  const [result, setResult] = useState<TestResult | null>(null);
  /** The test whose result is on screen, or null once it's let go or the player leaves the page. */
  const shownRef = useRef<TestInput | null>(null);

  useEffect(
    () => () => {
      shownRef.current = null;
    },
    [],
  );

  // A save's answer lands only on its own test, never on the next one. With its result gone, a failure would go unseen,
  // so the page's message says so instead.
  const save = useCallback(
    (input: TestInput) => {
      void saveTest(input).then((outcome) => {
        if (shownRef.current === input) setResult((shown) => shown && { ...shown, save: settled(outcome) });
        else if (!outcome.ok && outcome.reason === 'failed') keepUnsaved(input);
      });
    },
    [saveTest, keepUnsaved],
  );

  const show = useCallback(
    (kind: TestKind, finished: FinishedTest, startedBy: string | null): boolean => {
      const { counts, durationMs, consistency, keyCounts, points } = finished;
      if (counts.correctChars + counts.incorrectChars + counts.extraChars === 0) return false;
      const input: TestInput = { clientId: crypto.randomUUID(), wordList: 'english', ...kind, durationMs, ...counts, consistency, keyCounts };
      const account = usePlayer.getState();
      const { sub } = account;
      // A test whose session ended under it is still the typist's, to save once they're signed back in, never a guest's.
      const signedOut = sub === null && startedBy !== null;
      shownRef.current = input;
      setResult({
        input,
        points,
        finishedAt: new Date().toISOString(),
        sub: sub ?? startedBy,
        save: signedOut ? { status: 'signedOut' } : { status: 'saving', likely: likelySave(input, account) },
      });
      if (!signedOut) save(input);
      return true;
    },
    [save],
  );

  const retry = useCallback(() => {
    if (!result) return;
    setResult({ ...result, save: { status: 'failed', retrying: true } });
    save(result.input);
  }, [result, save]);

  const clear = useCallback(() => {
    shownRef.current = null;
    setResult(null);
  }, []);

  return { result, show, retry, clear };
}
