import { useCallback, useState } from 'react';

import { usePlayer } from '../store/player';

import { testNumbers } from '../lib/typing';

import type { FinishedTest } from '../components/Test/engine';
import type { SpeedPoint } from '../components/Test/speed';
import type { TestNumbers } from '../lib/typing';
import type { SavedTest, SaveOutcome } from '../types/player';
import type { TestInput, TestKind } from '../types/test';

/** Where a finished test's save stands. */
type SaveState =
  | { status: 'saving' }
  /** Saved to the account, or worked out for a guest, with what it earned. */
  | { status: 'saved'; saved: SavedTest }
  /** It didn't add up, so the server turned it away, or would have, and a retry can't help. */
  | { status: 'refused' }
  /** It didn't reach the account. Try again sends the same test, which saves once. */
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
  const { wpm, raw, accuracy } = savedOf(result)?.record ?? testNumbers(result.input);
  return { wpm, raw, accuracy };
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
 *   the next, a retry for a save that didn't land, and a way to clear it
 */
export function useTestResult(): UseTestResult {
  const saveTest = usePlayer((state) => state.saveTest);
  const [result, setResult] = useState<TestResult | null>(null);

  // A save's answer lands only on its own test, never on the next one.
  const save = useCallback(
    (input: TestInput) => {
      saveTest(input)
        .catch((): SaveOutcome => ({ ok: false, reason: 'failed' }))
        .then((outcome) => setResult((shown) => (shown?.input === input ? { ...shown, save: settled(outcome) } : shown)));
    },
    [saveTest],
  );

  const show = useCallback(
    (kind: TestKind, finished: FinishedTest, startedBy: string | null): boolean => {
      const { counts, durationMs, consistency, keyCounts, points } = finished;
      if (counts.correctChars + counts.incorrectChars + counts.extraChars === 0) return false;
      const input: TestInput = { clientId: crypto.randomUUID(), wordList: 'english', ...kind, durationMs, ...counts, consistency, keyCounts };
      const { sub } = usePlayer.getState();
      // A test whose session ended under it is still the typist's, to save once they're signed back in, never a guest's.
      const signedOut = sub === null && startedBy !== null;
      setResult({
        input,
        points,
        finishedAt: new Date().toISOString(),
        sub: sub ?? startedBy,
        save: { status: signedOut ? 'signedOut' : 'saving' },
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

  const clear = useCallback(() => setResult(null), []);

  return { result, show, retry, clear };
}
