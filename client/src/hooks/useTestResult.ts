import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { wholeSpeeds } from '../components/Test/speed';

import { moveOnceClosed } from './useChallengeLists';
import { usePlayer } from '../store/player';
import { useTestOptions } from '../store/test';

import { bestFor } from '../lib/bests';
import { isPlausible, testNumbers } from '../lib/typing';

import { KIBBLE_PER_TEST } from '../constants/economy';

import type { FinishedTest } from '../components/Test/engine';
import type { Run } from '../components/Test/run';
import type { SpeedPoint } from '../components/Test/speed';
import type { TestNumbers } from '../lib/typing';
import type { ChallengeAnswer, OpenChallenge, Rematch, SettledChallenge } from '../types/challenge';
import type { PlayerState, SavedTest, SaveOutcome } from '../types/player';
import type { TestInput } from '../types/test';

type SaveState =
  | { status: 'saving'; likely: SavedTest }
  | { status: 'saved'; saved: SavedTest; challenge: SettledChallenge | null }
  | { status: 'refused' }
  | { status: 'failed'; retrying: boolean }
  | { status: 'signedOut' }
  | { status: 'practice' }
  | { status: 'guest' };

export interface TestResult {
  input: TestInput;
  words: string[];
  points: SpeedPoint[];
  challenge: OpenChallenge | null;
  rematch: Rematch | null;
  finishedAt: string;
  sub: string | null;
  save: SaveState;
}

interface UseTestResult {
  result: TestResult | null;
  show: (run: Run, finished: FinishedTest, startedBy: string | null) => boolean;
  retry: () => void;
  clear: () => void;
}

export function savedOf(result: TestResult): SavedTest | null {
  return result.save.status === 'saved' ? result.save.saved : null;
}

export function fromAnotherAccount(result: TestResult, sub: string | null): boolean {
  return result.sub !== null && sub !== null && result.sub !== sub;
}

export function waitsForSignIn({ challenge, input, save }: TestResult): boolean {
  return challenge !== null && save.status === 'guest' && isPlausible(input);
}

function answerOf({ challenge, rematch, words, points }: TestResult): ChallengeAnswer | undefined {
  const speeds = wholeSpeeds(points);
  if (challenge) return { id: challenge.id, speeds };
  return rematch ? { rematchOf: rematch.of, words, speeds } : undefined;
}

function keepIfUnsaved(result: TestResult): void {
  const { save, sub, input } = result;
  const unsaved = save.status === 'signedOut' || (save.status === 'failed' && !save.retrying);
  if (unsaved && sub !== null) usePlayer.getState().keepUnsaved({ sub, input, answer: answerOf(result) });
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

function settled(outcome: SaveOutcome): SaveState {
  if (outcome.ok) return { status: 'saved', saved: outcome.saved, challenge: outcome.challenge };
  if (outcome.reason === 'refused') return { status: 'refused' };
  if (outcome.reason === 'stale') return { status: 'signedOut' };
  return { status: 'failed', retrying: false };
}

export function useTestResult(): UseTestResult {
  const saveTest = usePlayer((state) => state.saveTest);
  const signedInAs = usePlayer((state) => state.sub);
  const [result, setResultState] = useState<TestResult | null>(null);
  const resultRef = useRef<TestResult | null>(null);

  const setResult = useCallback((next: TestResult | null) => {
    resultRef.current = next;
    setResultState(next);
  }, []);

  const save = useCallback(
    (sent: TestResult) => {
      void saveTest(sent.input, answerOf(sent)).then((outcome) => {
        if (outcome.ok && outcome.challenge) moveOnceClosed(outcome.challenge);
        const answered = { ...sent, save: settled(outcome) };
        if (resultRef.current?.input === sent.input) setResult(answered);
        else keepIfUnsaved(answered);
      });
    },
    [saveTest, setResult],
  );

  const saveOnceSignedIn = useCallback(
    (typed: TestResult) => {
      const account = usePlayer.getState();
      if (account.sub === null || !waitsForSignIn(typed)) return;
      const sent: TestResult = { ...typed, sub: account.sub, save: { status: 'saving', likely: likelySave(typed.input, account) } };
      if (resultRef.current === typed) setResult(sent);
      save(sent);
    },
    [save, setResult],
  );

  useLayoutEffect(() => {
    if (resultRef.current) saveOnceSignedIn(resultRef.current);
  }, [signedInAs, saveOnceSignedIn]);

  const clear = useCallback(() => {
    const left = resultRef.current;
    setResult(null);
    if (!left) return;
    keepIfUnsaved(left);
    void usePlayer.getState().signInSettled().then(() => saveOnceSignedIn(left));
  }, [saveOnceSignedIn, setResult]);

  useEffect(() => clear, [clear]);

  const show = useCallback(
    ({ kind, practiceLetters, challenge, rematch, engine }: Run, finished: FinishedTest, startedBy: string | null): boolean => {
      const { counts, durationMs, consistency, keyCounts, points } = finished;
      const nothingTyped = counts.correctChars + counts.incorrectChars + counts.extraChars === 0;
      if (nothingTyped) return false;
      const input: TestInput = { clientId: crypto.randomUUID(), wordList: 'english', ...kind, durationMs, ...counts, consistency, keyCounts };
      const account = usePlayer.getState();
      const { sub } = account;
      let state: SaveState = { status: 'saving', likely: likelySave(input, account) };
      if (practiceLetters) state = { status: 'practice' };
      else if (startedBy !== null && startedBy !== sub) state = { status: 'signedOut' };
      else if (sub === null) state = { status: 'guest' };
      const typed: TestResult = {
        input,
        words: engine.session.words,
        points,
        challenge,
        rematch,
        finishedAt: new Date().toISOString(),
        sub: startedBy ?? sub,
        save: state,
      };
      setResult(typed);
      if (rematch && isPlausible(input)) useTestOptions.getState().endRematch();
      if (state.status === 'saving') save(typed);
      return true;
    },
    [save, setResult],
  );

  const retry = (): void => {
    if (!result) return;
    setResult({ ...result, save: { status: 'failed', retrying: true } });
    save(result);
  };

  return { result, show, retry, clear };
}
