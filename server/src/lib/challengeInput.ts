import type { Mode } from '../constants';

export interface TestKind {
  mode: Mode;
  length: number;
  punctuation: boolean;
  numbers: boolean;
}

export function wordsFit(words: string[], { mode, length, punctuation, numbers }: TestKind): boolean {
  if (mode === 'words' && words.length !== length) return false;
  return words.every((word) => (punctuation || !/[A-Z,.?!]/.test(word)) && (numbers || !/\d/.test(word)));
}

export function speedsFit(speeds: number[], durationMs: number): boolean {
  return speeds.length === Math.round(durationMs / 1000);
}
