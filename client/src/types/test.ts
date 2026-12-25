/** A test runs for a time or for a number of words. */
export type Mode = 'time' | 'words';

/** Presses and misses per expected character, as `[presses, misses]`. */
export type KeyCounts = Record<string, [number, number]>;

/** One of the 28 combinations a personal best belongs to. */
export interface TestKind {
  mode: Mode;
  /** Seconds for a time test, words for a words test. */
  length: number;
  punctuation: boolean;
  numbers: boolean;
}

/** A finished test as the browser sends it. */
export interface TestInput extends TestKind {
  /** A UUID the browser made, so a retried save saves once. */
  clientId: string;
  wordList: 'english';
  /** Typing time only, so a pause adds nothing. */
  durationMs: number;
  correctChars: number;
  incorrectChars: number;
  extraChars: number;
  missedChars: number;
  /** 0 to 100, from the per second raw speed. */
  consistency: number;
  keyCounts: KeyCounts;
}
