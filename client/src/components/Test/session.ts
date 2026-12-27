import { countChars } from '../../lib/typing';

import type { KeyCounts } from '../../types/test';

const MAX_TYPED = 17;

export interface SecondTally {
  presses: number;
  errors: number;
  correct: number;
}

export interface Session {
  words: string[];
  typed: string[];
  keyCounts: KeyCounts;
  seconds: SecondTally[];
}

export function createSession(words: string[]): Session {
  return { words, typed: [''], keyCounts: {}, seconds: [] };
}

export function quietSecond(seconds: readonly SecondTally[]): SecondTally {
  return { presses: 0, errors: 0, correct: seconds.at(-1)?.correct ?? 0 };
}

function countPress(keyCounts: KeyCounts, expected: string, missed: boolean): void {
  const [presses, misses] = keyCounts[expected] ?? [0, 0];
  keyCounts[expected] = [presses + 1, misses + (missed ? 1 : 0)];
}

function tally(session: Session, second: number, press: 'none' | 'ok' | 'error'): void {
  const { seconds } = session;
  while (seconds.length <= second) seconds.push(quietSecond(seconds));
  const slot = seconds[second];
  if (press !== 'none') slot.presses++;
  if (press === 'error') slot.errors++;
  slot.correct = countChars(session.words, session.typed).correctChars;
}

export function typeChar(session: Session, char: string, second: number): boolean {
  const { words, typed, keyCounts } = session;
  const index = typed.length - 1;
  const word = words[index];
  const attempt = typed[index];
  if (char === ' ') {
    if (attempt === '') return false;
    const skipped = attempt.length < word.length;
    countPress(keyCounts, skipped ? word[attempt.length] : ' ', skipped);
    typed.push('');
    tally(session, second, skipped ? 'error' : 'ok');
    return true;
  }
  if (attempt.length >= MAX_TYPED) return false;
  const expected = attempt.length < word.length ? word[attempt.length] : null;
  if (expected !== null) countPress(keyCounts, expected, char !== expected);
  typed[index] = attempt + char;
  tally(session, second, char === expected ? 'ok' : 'error');
  return true;
}

export function deleteBack(session: Session, whole: boolean, second: number): boolean {
  const { words, typed } = session;
  const index = typed.length - 1;
  if (typed[index].length > 0) {
    typed[index] = whole ? '' : typed[index].slice(0, -1);
  } else if (index > 0 && typed[index - 1] !== words[index - 1]) {
    typed.pop();
    if (whole) typed[index - 1] = '';
  } else {
    return false;
  }
  tally(session, second, 'none');
  return true;
}
