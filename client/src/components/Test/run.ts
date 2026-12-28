import { createEngine } from './engine';

import { createWordStream, generateWords } from '../../lib/words';

import type { Engine } from './engine';
import type { TestKind } from '../../types/test';

export interface Run {
  id: number;
  kind: TestKind;
  engine: Engine;
  nextWord?: () => string;
}

let runs = 0;

function startRun(kind: TestKind, words: string[], nextWord?: () => string): Run {
  runs += 1;
  return { id: runs, kind, engine: createEngine(kind, words, nextWord), nextWord };
}

export function newRun(kind: TestKind): Run {
  const options = { punctuation: kind.punctuation, numbers: kind.numbers, practiceLetters: null };
  if (kind.mode === 'words') return startRun(kind, generateWords(kind.length, options));
  return startRun(kind, [], createWordStream(options).next);
}

export function replayRun({ kind, engine, nextWord }: Run): Run {
  return startRun(kind, [...engine.session.words], nextWord);
}
