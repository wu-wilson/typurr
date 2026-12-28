import { createEngine } from './engine';

import { createWordStream, generateWords } from '../../lib/words';

import type { Engine } from './engine';
import type { TestKind } from '../../types/test';

export interface Run {
  id: number;
  kind: TestKind;
  practiceLetters: readonly string[] | null;
  engine: Engine;
  nextWord?: () => string;
}

let runs = 0;

function startRun(kind: TestKind, practiceLetters: Run['practiceLetters'], words: string[], nextWord?: () => string): Run {
  runs += 1;
  return { id: runs, kind, practiceLetters, engine: createEngine(kind, words, nextWord), nextWord };
}

export function newRun(kind: TestKind, practiceLetters: Run['practiceLetters']): Run {
  const options = { punctuation: kind.punctuation, numbers: kind.numbers, practiceLetters };
  if (kind.mode === 'words') return startRun(kind, practiceLetters, generateWords(kind.length, options));
  return startRun(kind, practiceLetters, [], createWordStream(options).next);
}

export function replayRun({ kind, practiceLetters, engine, nextWord }: Run): Run {
  return startRun(kind, practiceLetters, [...engine.session.words], nextWord);
}
