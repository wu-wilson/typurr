export type Mode = 'time' | 'words';

export type KeyCounts = Record<string, [presses: number, misses: number]>;

export interface TestKind {
  mode: Mode;
  length: number;
  punctuation: boolean;
  numbers: boolean;
}

export interface TestInput extends TestKind {
  clientId: string;
  wordList: 'english';
  durationMs: number;
  correctChars: number;
  incorrectChars: number;
  extraChars: number;
  missedChars: number;
  consistency: number;
  keyCounts: KeyCounts;
}
