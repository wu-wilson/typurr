import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { newRun, replayRun } from '../components/Test/run';

import { useKeystrokeStore } from './useKeystrokes';
import { useTestKind } from './useTestKind';
import { useTestLimits } from './useTestLimits';
import { useTestResult } from './useTestResult';
import { useTestOptions } from '../store/test';

import { IDLE_END_MS } from '../constants/typing';

import type { Keystrokes } from './useKeystrokes';
import type { TestResult } from './useTestResult';
import type { Run } from '../components/Test/run';

/** Characters that type nothing: controls, format characters and marks, like an emoji's joiners and selectors. */
const UNTYPED = /[\p{Cc}\p{Cf}\p{M}]/u;

/** Where a test stands: ready for its first key, running, paused, on its results, or ended unsaved after 10 idle seconds. */
export type TestPhase = 'ready' | 'running' | 'paused' | 'done' | 'abandoned';

/** The typing test's state and what can be done to it. */
export interface TypingTest {
  phase: TestPhase;
  /** The phase as of now, for handlers that run between renders. */
  phaseRef: React.RefObject<TestPhase>;
  run: Run;
  result: TestResult | null;
  inputRef: React.RefObject<HTMLInputElement | null>;
  /** Types text into a ready or running test, which its first character other than a space starts. */
  type: (text: string) => void;
  /** Deletes back a letter, or a word with `whole`. */
  back: (whole: boolean) => void;
  /** Notes a key that typed nothing, which still holds off the idle limit. */
  touch: () => void;
  /** Pauses a running test, leaving focus where it is, or ends one that has reached a limit. */
  pause: () => void;
  /** Resumes a paused test, which holds off the idle limit as a key does. */
  resume: () => void;
  /** Starts a fresh test in the latest combination. */
  restart: () => void;
  /** Starts the finished test's words again in their own combination, for Same words. */
  replay: () => void;
  /** Sends a result that didn't save again, as the same test, so it saves once. */
  retrySave: () => void;
  /** A click or tap on the words: resumes a paused test, or gives a ready or running one focus. */
  focusWords: () => void;
  /** Keystrokes that changed what's typed, which the test's own components redraw with through `useKeystrokes`. */
  keystrokes: Keystrokes;
}

/**
 * The typing test's engine as React state: one test at a time, its phase and its results.
 * @returns The test and its controls, whose keystrokes redraw only what listens to them, not the page around it
 */
export function useTypingTest(): TypingTest {
  const kind = useTestKind();
  // The words card's own picks, apart from the default test the kind falls back on, so a pick can be told from a new default.
  const picks = useTestOptions(useShallow(({ picked, punctuation, numbers }) => ({ picked, punctuation, numbers })));
  const picksRef = useRef(picks);
  const inputRef = useRef<HTMLInputElement>(null);
  const kindRef = useRef(kind);
  const [run, setRun] = useState(() => newRun(kind));
  const runRef = useRef(run);
  const [phase, setPhaseState] = useState<TestPhase>('ready');
  const phaseRef = useRef<TestPhase>('ready');
  const { result, show, retry: retrySave, clear } = useTestResult();
  const keystrokes = useKeystrokeStore();

  const setPhase = useCallback((next: TestPhase) => {
    phaseRef.current = next;
    setPhaseState(next);
  }, []);

  const start = useCallback(
    (next: Run) => {
      runRef.current = next;
      setRun(next);
      clear();
      setPhase('ready');
    },
    [clear, setPhase],
  );

  const restart = useCallback(() => start(newRun(kindRef.current)), [start]);

  const replay = useCallback(() => start(replayRun(runRef.current)), [start]);

  // A pick on the words card starts a fresh test at once, even over a test left alone. A new default, like the account's
  // default test a sign in brings or a desktop's as a phone turns on its side, replaces only a test still waiting for its
  // first key. A test under way, a result and a test left alone stay on screen, and the next test follows the change.
  // Before paint, so the old test's words never show under a new pick.
  useLayoutEffect(() => {
    kindRef.current = kind;
    const picked = picksRef.current !== picks;
    picksRef.current = picks;
    if (runRef.current.kind !== kind && (picked || phaseRef.current === 'ready')) start(newRun(kind));
  }, [kind, picks, start]);

  // Each acts once, only while the test runs, so a tick already due as a test ends can't end it again or save it twice.
  const finish = useCallback(
    (now: number) => {
      if (phaseRef.current !== 'running') return;
      const current = runRef.current;
      if (!show(current.kind, current.engine.finish(now))) {
        // Nothing typed, so nothing to show or save: the next test, in the latest combination, with focus on the words.
        restart();
        return;
      }
      // Done before the blur, so the blur doesn't read as a pause. It lowers a phone's keyboard.
      setPhase('done');
      inputRef.current?.blur();
    },
    [restart, setPhase, show],
  );

  const abandon = useCallback(() => {
    if (phaseRef.current !== 'running') return;
    runRef.current.engine.pause(performance.now());
    setPhase('abandoned');
    inputRef.current?.blur();
  }, [setPhase]);

  // Ends a test that has reached a limit, answering whether it did. 10 seconds without a key come first: when the time has
  // run out as well, as behind a dialog that held the page still, nobody was typing as it did.
  const endAtLimit = useCallback(
    (now: number): boolean => {
      const { engine } = runRef.current;
      if (engine.idleMs(now) >= IDLE_END_MS) abandon();
      else if (engine.over(now)) finish(now);
      else return false;
      return true;
    },
    [abandon, finish],
  );

  useTestLimits(phase === 'running', endAtLimit);

  const type = useCallback(
    (text: string) => {
      if (phaseRef.current !== 'ready' && phaseRef.current !== 'running') return;
      const now = performance.now();
      const { engine } = runRef.current;
      let changed = false;
      // Characters no word can hold as one letter type nothing.
      for (const char of text) {
        if (engine.over(now)) break;
        // Most emoji are two code units, which a word can't hold as one letter, so they type nothing too.
        if (char.length === 1 && !UNTYPED.test(char)) changed = engine.type(char, now) || changed;
      }
      if (engine.started() && phaseRef.current === 'ready') setPhase('running');
      if (engine.over(now)) finish(now);
      else if (changed) keystrokes.note();
    },
    [finish, keystrokes, setPhase],
  );

  const back = useCallback((whole: boolean) => {
    if (phaseRef.current !== 'ready' && phaseRef.current !== 'running') return;
    if (runRef.current.engine.back(whole, performance.now())) keystrokes.note();
  }, [keystrokes]);

  const touch = useCallback(() => runRef.current.engine.touch(performance.now()), []);

  // A test that reached a limit before a tick noticed ends here, rather than pausing with nothing left.
  const pause = useCallback(() => {
    if (phaseRef.current !== 'running') return;
    const now = performance.now();
    if (endAtLimit(now)) return;
    runRef.current.engine.pause(now);
    setPhase('paused');
  }, [endAtLimit, setPhase]);

  // The key or click that resumes counts as a key, so the time idle before the pause can't end the test moments later.
  const resume = useCallback(() => {
    if (phaseRef.current !== 'paused') return;
    const now = performance.now();
    const { engine } = runRef.current;
    engine.resume(now);
    engine.touch(now);
    setPhase('running');
    inputRef.current?.focus({ preventScroll: true });
  }, [setPhase]);

  // A test left alone takes no keys, so focus stays where its Enter starts the next one. Focus asked for again brings a
  // phone's keyboard back up, as after Android's Back lowers it mid test and leaves the words focused.
  const focusWords = useCallback(() => {
    if (phaseRef.current === 'paused') resume();
    else if (phaseRef.current === 'ready' || phaseRef.current === 'running') inputRef.current?.focus({ preventScroll: true });
  }, [resume]);

  return { phase, phaseRef, run, result, inputRef, type, back, touch, pause, resume, restart, replay, retrySave, focusWords, keystrokes };
}
