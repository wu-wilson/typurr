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

type SaveState =
  | { status: 'saving'; likely: SavedTest }
  | { status: 'saved'; saved: SavedTest }
  | { status: 'refused' }
  | { status: 'failed'; retrying: boolean }
  | { status: 'signedOut' };

export interface TestResult {
  input: TestInput;
  points: SpeedPoint[];
  finishedAt: string;
  sub: string | null;
  save: SaveState;
}

interface UseTestResult {
  result: TestResult | null;
  show: (kind: TestKind, finished: FinishedTest, startedBy: string | null) => boolean;
  retry: () => void;
  clear: () => void;
}

export function savedOf(result: TestResult): SavedTest | null {
  return result.save.status === 'saved' ? result.save.saved : null;
}

export function fromAnotherAccount(result: TestResult, sub: string | null): boolean {
  return result.sub !== null && sub !== null && result.sub !== sub;
}

export function numbersOf(result: TestResult): TestNumbers {
  return savedOf(result)?.record ?? testNumbers(result.input);
}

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

function saveStateOf(outcome: SaveOutcome): SaveState {
  if (outcome.ok) return { status: 'saved', saved: outcome.saved };
  if (outcome.reason === 'refused') return { status: 'refused' };
  if (outcome.reason === 'stale') return { status: 'signedOut' };
  return { status: 'failed', retrying: false };
}

export function useTestResult(): UseTestResult {
  const saveTest = usePlayer((state) => state.saveTest);
  const keepUnsaved = usePlayer((state) => state.keepUnsaved);
  const [result, setResult] = useState<TestResult | null>(null);
  const shownRef = useRef<TestInput | null>(null);

  useEffect(
    () => () => {
      shownRef.current = null;
    },
    [],
  );

  const save = useCallback(
    (input: TestInput) => {
      void saveTest(input).then((outcome) => {
        if (shownRef.current === input) setResult((shown) => shown && { ...shown, save: saveStateOf(outcome) });
        else if (!outcome.ok && outcome.reason === 'failed') keepUnsaved(input);
      });
    },
    [saveTest, keepUnsaved],
  );

  const show = useCallback(
    (kind: TestKind, finished: FinishedTest, startedBy: string | null): boolean => {
      const { counts, durationMs, consistency, keyCounts, points } = finished;
      const nothingTyped = counts.correctChars + counts.incorrectChars + counts.extraChars === 0;
      if (nothingTyped) return false;
      const input: TestInput = { clientId: crypto.randomUUID(), wordList: 'english', ...kind, durationMs, ...counts, consistency, keyCounts };
      const account = usePlayer.getState();
      const { sub } = account;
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
