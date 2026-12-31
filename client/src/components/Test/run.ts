import { createEngine } from './engine';

import { createWordStream, generateWords } from '../../lib/words';

import type { Engine } from './engine';
import type { OpenChallenge, Rematch } from '../../types/challenge';
import type { TestKind } from '../../types/test';

interface RunSource {
  kind: TestKind;
  practiceLetters: readonly string[] | null;
  challenge: OpenChallenge | null;
  rematch: Rematch | null;
  nextWord?: () => string;
}

export interface Run extends RunSource {
  id: number;
  engine: Engine;
}

let runs = 0;

function startRun(source: RunSource, words: string[]): Run {
  runs += 1;
  return { ...source, id: runs, engine: createEngine(source.kind, words, source.nextWord) };
}

export function newRun(kind: TestKind, practiceLetters: Run['practiceLetters'], rematch: Run['rematch']): Run {
  const options = { punctuation: kind.punctuation, numbers: kind.numbers, practiceLetters };
  const source = { kind, practiceLetters, challenge: null, rematch };
  if (kind.mode === 'words') return startRun(source, generateWords(kind.length, options));
  return startRun({ ...source, nextWord: createWordStream(options).next }, []);
}

export function challengeRun(challenge: OpenChallenge): Run {
  const { kind, words } = challenge;
  const options = { punctuation: kind.punctuation, numbers: kind.numbers, practiceLetters: null };
  const source = { kind, practiceLetters: null, challenge, rematch: null };
  if (kind.mode === 'words') return startRun(source, [...words]);
  return startRun({ ...source, nextWord: createWordStream(options, words).next }, [...words]);
}

export function replayRun(run: Run): Run {
  return startRun(run, [...run.engine.session.words]);
}
