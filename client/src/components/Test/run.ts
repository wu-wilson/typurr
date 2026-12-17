import { createEngine } from './engine';

import { createWordStream, generateWords } from '../../lib/words';

import type { Engine } from './engine';
import type { TestKind } from '../../types/test';

/** One test: its combination, its engine and an id that changes with every new test. */
export interface Run {
  id: number;
  kind: TestKind;
  engine: Engine;
}

let runs = 0;

/**
 * Starts a test with fresh words, or replays earlier words for Same words.
 * @param kind - The mode, length, punctuation and numbers
 * @param replay - The words to show again, if any, after which a time test keeps adding new words
 * @returns The new test
 */
export function newRun(kind: TestKind, replay?: readonly string[]): Run {
  const options = { punctuation: kind.punctuation, numbers: kind.numbers };
  runs += 1;
  if (kind.mode === 'words') {
    return { id: runs, kind, engine: createEngine(kind, replay ? [...replay] : generateWords(kind.length, options)) };
  }
  return { id: runs, kind, engine: createEngine(kind, replay ? [...replay] : [], createWordStream(options).next) };
}
