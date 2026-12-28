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

const TICK_MS = 100;

const UNTYPED = /[\p{Cc}\p{Cf}\p{M}]/u;

const SPACES = /\p{Zs}/gu;

export type TestPhase = 'ready' | 'running' | 'paused' | 'done' | 'abandoned';

export interface TypingTest {
  phase: TestPhase;
  phaseRef: React.RefObject<TestPhase>;
  run: Run;
  result: TestResult | null;
  inputRef: React.RefObject<HTMLInputElement | null>;
  type: (text: string) => void;
  back: (whole: boolean) => void;
  touch: () => void;
  pause: () => void;
  resume: () => void;
  restart: () => void;
  replay: () => void;
  retrySave: () => void;
  focusWords: () => void;
  keystrokes: StoreApi<number>;
}

export function useTypingTest(): TypingTest {
  const kind = useTestKind();
  const picks = useTestOptions();
  const picksRef = useRef(picks);
  const inputRef = useRef<HTMLInputElement>(null);
  const kindRef = useRef(kind);
  const [run, setRun] = useState(() => newRun(kind, picks.practiceLetters));
  const runRef = useRef(run);
  const [phase, setPhaseState] = useState<TestPhase>('ready');
  const phaseRef = useRef<TestPhase>('ready');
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

  const restart = useCallback(() => start(newRun(kindRef.current, picksRef.current.practiceLetters)), [start]);

  const replay = useCallback(() => start(replayRun(runRef.current)), [start]);

  useLayoutEffect(() => {
    kindRef.current = kind;
    const picked = picksRef.current !== picks;
    picksRef.current = picks;
    const outdated = runRef.current.kind !== kind || runRef.current.practiceLetters !== picks.practiceLetters;
    if (outdated && (picked || phaseRef.current === 'ready')) start(newRun(kind, picks.practiceLetters));
  }, [kind, picks, start]);

  const finish = useCallback(
    (now: number) => {
      if (phaseRef.current !== 'running') return;
      const current = runRef.current;
      if (!show(current, current.engine.finish(now), startedByRef.current)) {
        restart();
        return;
      }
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
      for (const char of text.replace(SPACES, ' ')) {
        const fitsOneLetter = char.length === 1 && !UNTYPED.test(char);
        if (fitsOneLetter) changed = engine.type(char, now) || changed;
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

  const resume = useCallback(() => {
    if (phaseRef.current !== 'paused') return;
    const now = performance.now();
    const { engine } = runRef.current;
    engine.resume(now);
    engine.touch(now);
    setPhase('running');
    inputRef.current?.focus({ preventScroll: true });
  }, [setPhase]);

  const focusWords = useCallback(() => {
    if (phaseRef.current === 'paused') resume();
    else if (phaseRef.current === 'ready' || phaseRef.current === 'running') inputRef.current?.focus({ preventScroll: true });
  }, [resume]);

  return { phase, phaseRef, run, result, inputRef, type, back, touch, pause, resume, restart, replay, retrySave, focusWords, keystrokes };
}
