import { countChars } from '../../lib/typing';

import type { KeyCounts } from '../../types/test';

/** The most letters a word holds, extras included, so a stuck key can't run it off a 320px phone's line. */
const MAX_TYPED = 17;

/** What one second of typing held. */
export interface SecondTally {
  /** Character keys pressed, spaces included. */
  presses: number;
  /** Wrong letters, extra letters and spaces that skipped part of a word. */
  errors: number;
  /** Correct characters in the whole test by the end of this second. */
  correct: number;
}

/** A test's words and what's typed, which the engine changes in place before each redraw. */
export interface Session {
  words: string[];
  /** What was typed for each word so far. The last entry is the word the caret is in. */
  typed: string[];
  keyCounts: KeyCounts;
  /** One tally per second of typing time, from the first character. */
  seconds: SecondTally[];
}

/**
 * Starts a session on its words, with the caret before the first letter.
 * @param words - The words shown, in order
 * @returns The session
 */
export function createSession(words: string[]): Session {
  return { words, typed: [''], keyCounts: {}, seconds: [] };
}

/**
 * A second nothing was typed in, which keeps the correct characters so far.
 * @param seconds - The seconds before it
 * @returns Its tally
 */
export function quietSecond(seconds: readonly SecondTally[]): SecondTally {
  return { presses: 0, errors: 0, correct: seconds.at(-1)?.correct ?? 0 };
}

/**
 * Counts a press under the character the test expected.
 * @param keyCounts - The test's key counts, changed in place
 * @param expected - The character the test expected
 * @param missed - Whether the press missed it
 */
function countPress(keyCounts: KeyCounts, expected: string, missed: boolean): void {
  const [presses, misses] = keyCounts[expected] ?? [0, 0];
  keyCounts[expected] = [presses + 1, misses + (missed ? 1 : 0)];
}

/**
 * Adds a key to its second's tally, then notes the correct characters so far.
 * @param session - The session, changed in place
 * @param second - Which second of typing time it landed in, from 0
 * @param press - How the key went, or none for a backspace, which adds no press
 */
function tally(session: Session, second: number, press: 'none' | 'ok' | 'error'): void {
  const { seconds } = session;
  while (seconds.length <= second) seconds.push(quietSecond(seconds));
  const slot = seconds[second];
  if (press !== 'none') slot.presses++;
  if (press === 'error') slot.errors++;
  slot.correct = countChars(session.words, session.typed).correctChars;
}

/**
 * Types one character.
 * @param session - The session, changed in place
 * @param char - One character
 * @param second - Which second of typing time it landed in, from 0
 * @returns Whether it changed anything
 */
export function typeChar(session: Session, char: string, second: number): boolean {
  const { words, typed, keyCounts } = session;
  const index = typed.length - 1;
  const word = words[index];
  const attempt = typed[index];
  // A space moves to the next word, unless the word is still empty.
  if (char === ' ') {
    if (attempt === '') return false;
    const skipped = attempt.length < word.length;
    countPress(keyCounts, skipped ? word[attempt.length] : ' ', skipped);
    typed.push('');
    tally(session, second, skipped ? 'error' : 'ok');
    return true;
  }
  if (attempt.length >= Math.max(word.length, MAX_TYPED)) return false;
  // Past a word's end a letter is extra, which no key counts, since nothing was expected there.
  const expected = attempt.length < word.length ? word[attempt.length] : null;
  if (expected !== null) countPress(keyCounts, expected, char !== expected);
  typed[index] = attempt + char;
  tally(session, second, char === expected ? 'ok' : 'error');
  return true;
}

/**
 * Deletes back a letter, or the whole word with `whole`.
 * @param session - The session, changed in place
 * @param whole - Deletes the word, as Ctrl or Alt with Backspace does
 * @param second - Which second of typing time it landed in, from 0
 * @returns Whether it changed anything
 */
export function deleteBack(session: Session, whole: boolean, second: number): boolean {
  const { words, typed } = session;
  const index = typed.length - 1;
  if (typed[index].length > 0) {
    typed[index] = whole ? '' : typed[index].slice(0, -1);
  } else if (index > 0 && typed[index - 1] !== words[index - 1]) {
    // From an empty word it steps back into the word before, but only when that word has a mistake to fix.
    typed.pop();
    if (whole) typed[index - 1] = '';
  } else {
    return false;
  }
  tally(session, second, 'none');
  return true;
}
