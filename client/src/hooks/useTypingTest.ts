import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createStore } from 'zustand';

import { newRun, replayRun } from '../components/Test/run';

import { useTestKind } from './useTestKind';
import { useTestResult } from './useTestResult';
import { usePlayer } from '../store/player';
import { useTestOptions } from '../store/test';

import { IDLE_END_MS } from '../constants/typing';

import type { TestResult } from './useTestResult';
import type { Run } from '../components/Test/run';
import type { StoreApi } from 'zustand';

/** How often (ms) a running test checks its limits. */
const TICK_MS = 100;

/** Characters that type nothing: controls, format characters and marks, like an emoji's joiners and selectors. */
const UNTYPED = /[\p{Cc}\p{Cf}\p{M}]/u;

/** Every space a keyboard sends, like the no-break space of Option and Space on a Mac, each typed as a plain one. */
const SPACES = /\p{Zs}/gu;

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
  /** Notes a key without typing anything, which holds off the idle limit, or ends a test that has reached a limit. */
  touch: () => void;
  /** Pauses a running test, leaving focus where it is, or ends one that has reached a limit. */
  pause: () => void;
  /** Resumes a paused test, with focus on the words, and holds off the idle limit as a key does. */
  resume: () => void;
  /** Starts a fresh test in the latest combination. */
  restart: () => void;
  /** Starts the finished test's words again in their own combination, for Same words. */
  replay: () => void;
  /** Sends a result that didn't save again, as the same test, so it saves once. */
  retrySave: () => void;
  /** A click or tap on the words: resumes a paused test, or gives a ready or running one focus. */
  focusWords: () => void;
  /** How many keystrokes have changed what's typed, as a store, so one redraws only what listens to it. */
  keystrokes: StoreApi<number>;
}

/**
 * The typing test's engine as React state: one test at a time, its phase and its results.
 * @returns The test and its controls, whose keystrokes redraw only what listens to them, not the page around it
 */
export function useTypingTest(): TypingTest {
  const kind = useTestKind();
  // New with each pick on the words card, so a pick can be told from a new default, which changes the kind too.
  const picks = useTestOptions();
  const picksRef = useRef(picks);
  const inputRef = useRef<HTMLInputElement>(null);
  const kindRef = useRef(kind);
  const [run, setRun] = useState(() => newRun(kind));
  const runRef = useRef(run);
  const [phase, setPhaseState] = useState<TestPhase>('ready');
  const phaseRef = useRef<TestPhase>('ready');
  /** The account signed in as the test's first key landed, or null for a guest. */
  const startedByRef = useRef<string | null>(null);
  const { result, show, retry: retrySave, clear } = useTestResult();
  const [keystrokes] = useState(() => createStore<number>(() => 0));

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

  // `finish` and `abandon` act only while the test runs, so a tick already due as a test ends can't end it again or save
  // it twice.
  const finish = useCallback(
    (now: number) => {
      if (phaseRef.current !== 'running') return;
      const current = runRef.current;
      if (!show(current.kind, current.engine.finish(now), startedByRef.current)) {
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

  useEffect(() => {
    if (phase !== 'running') return;
    const timer = window.setInterval(() => endAtLimit(performance.now()), TICK_MS);
    return () => window.clearInterval(timer);
  }, [phase, endAtLimit]);

  const type = useCallback(
    (text: string) => {
      if (phaseRef.current !== 'ready' && phaseRef.current !== 'running') return;
      const now = performance.now();
      const { engine } = runRef.current;
      let changed = false;
      // Characters no word can hold as one letter type nothing, like most emoji, which are two code units.
      for (const char of text.replace(SPACES, ' ')) {
        if (char.length === 1 && !UNTYPED.test(char)) changed = engine.type(char, now) || changed;
      }
      if (changed && phaseRef.current === 'ready') {
        startedByRef.current = usePlayer.getState().sub;
        setPhase('running');
      }
      if (!endAtLimit(now) && changed) keystrokes.setState((count) => count + 1);
    },
    [endAtLimit, keystrokes, setPhase],
  );

  const back = useCallback((whole: boolean) => {
    if (phaseRef.current !== 'ready' && phaseRef.current !== 'running') return;
    if (runRef.current.engine.back(whole, performance.now())) keystrokes.setState((count) => count + 1);
  }, [keystrokes]);

  // A test that reached a limit before a tick noticed ends with the next key or blur, rather than going on or pausing with
  // nothing left.
  const touch = useCallback(() => {
    const now = performance.now();
    if (!endAtLimit(now)) runRef.current.engine.touch(now);
  }, [endAtLimit]);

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
