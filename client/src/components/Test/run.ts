import { createEngine } from './engine';

import { createWordStream, generateWords } from '../../lib/words';

import type { Engine } from './engine';
import type { TestKind } from '../../types/test';

/** One test: its combination, its engine and an id that changes with every new test. */
export interface Run {
  id: number;
  kind: TestKind;
  engine: Engine;
  /** Gives a time test its next word, which Same words goes on with. A words test has all of its words from the start. */
  more?: () => string;
}

let runs = 0;

/**
 * Starts a test on its words.
 * @param kind - The mode, length, punctuation and numbers
 * @param words - The words to start with
 * @param more - Gives the next word, for a time test
 * @returns The new test
 */
function startRun(kind: TestKind, words: string[], more?: () => string): Run {
  runs += 1;
  return { id: runs, kind, engine: createEngine(kind, words, more), more };
}

/**
 * Starts a test with fresh words.
 * @param kind - The mode, length, punctuation and numbers
 * @returns The new test
 */
export function newRun(kind: TestKind): Run {
  const options = { punctuation: kind.punctuation, numbers: kind.numbers };
  if (kind.mode === 'words') return startRun(kind, generateWords(kind.length, options));
  return startRun(kind, [], createWordStream(options).next);
}

/**
 * Starts a finished test's words again in its own combination, for Same words.
 * @param run - The finished test
 * @returns The new test, where a time test's words go on from where they stopped, so no sentence breaks off partway
 */
export function replayRun({ kind, engine, more }: Run): Run {
  return startRun(kind, [...engine.session.words], more);
}
