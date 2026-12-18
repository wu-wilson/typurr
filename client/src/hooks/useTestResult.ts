import { useCallback, useEffect, useRef, useState } from 'react';

import { usePlayer } from '../store/player';

import { testNumbers } from '../lib/typing';

import type { FinishedTest } from '../components/Test/engine';
import type { Run } from '../components/Test/run';
import type { SpeedPoint } from '../components/Test/speed';
import type { TestNumbers } from '../lib/typing';
import type { SavedTest, SaveOutcome } from '../types/player';
import type { TestInput } from '../types/test';

/** Where a finished test's save stands. */
type SaveState =
  | { status: 'saving' }
  /** Saved to the account, or worked out for a guest, with what it earned. */
  | { status: 'saved'; saved: SavedTest }
  /** It didn't add up, so the server turned it away, or would have, and a retry can't help. */
  | { status: 'refused' }
  /** It didn't reach the account. Try again sends the same test, which saves once. */
  | { status: 'failed'; retrying: boolean }
  /** The session ended before it saved. */
  | { status: 'signedOut' };

/** A finished test on the results screen. */
export interface TestResult {
  input: TestInput;
  /** Each second's speed and errors, for the chart. */
  points: SpeedPoint[];
  /** The words shown, for Same words. */
  words: string[];
  /** ISO time it finished, on this device's clock. */
  finishedAt: string;
  /** The account it was typed under, or null for a guest's, which nothing was sent for or kept. */
  sub: string | null;
  save: SaveState;
}

/** Result of {@link useTestResult}. */
interface UseTestResult {
  result: TestResult | null;
  /** Shows a finished test and saves it. Returns false, showing nothing, when nothing was typed. */
  show: (run: Run, finished: FinishedTest) => boolean;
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
  const shownRef = useRef<TestInput | null>(null);

  // Once the page goes, a save's answer changes nothing, so the line about a session that ended shows on the next page.
  useEffect(
    () => () => {
      shownRef.current = null;
    },
    [],
  );

  const save = useCallback(
    (input: TestInput) => {
      saveTest(input)
        .catch((): SaveOutcome => ({ ok: false, reason: 'failed' }))
        .then((outcome) => {
          if (shownRef.current !== input) return;
          const next = settled(outcome);
          // The result says why this test didn't save, so the page's own line about the session would say it twice.
          if (next.status === 'signedOut') {
            const { notices, dismissNotice } = usePlayer.getState();
            for (const notice of notices) if (notice.kind === 'sessionEnded') dismissNotice(notice.id);
          }
          setResult((shown) => (shown?.input === input ? { ...shown, save: next } : shown));
        });
    },
    [saveTest],
  );

  const show = useCallback(
    (run: Run, finished: FinishedTest): boolean => {
      const { counts, durationMs, consistency, keyCounts, points } = finished;
      if (counts.correctChars + counts.incorrectChars + counts.extraChars === 0) return false;
      const input: TestInput = { clientId: crypto.randomUUID(), wordList: 'english', ...run.kind, durationMs, ...counts, consistency, keyCounts };
      shownRef.current = input;
      setResult({
        input,
        points,
        words: [...run.engine.session.words],
        finishedAt: new Date().toISOString(),
        sub: usePlayer.getState().sub,
        save: { status: 'saving' },
      });
      save(input);
      return true;
    },
    [save],
  );

  const retry = useCallback(() => {
    if (!result) return;
    const { status } = result.save;
    const waiting = result.save.status === 'failed' && result.save.retrying;
    if ((status !== 'failed' && status !== 'signedOut') || waiting) return;
    setResult({ ...result, save: { status: 'failed', retrying: true } });
    save(result.input);
  }, [result, save]);

  const clear = useCallback(() => {
    shownRef.current = null;
    setResult(null);
  }, []);

  return { result, show, retry, clear };
}
