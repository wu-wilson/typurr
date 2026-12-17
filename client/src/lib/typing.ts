import { LENGTHS, MAX_RAW, MAX_WPM, TIME_TEST_SLACK_MS, WORDS_TEST_MS } from '../constants/typing';

import type { TestInput } from '../types/test';

/** A test's four character counts. */
export interface CharCounts {
  correctChars: number;
  incorrectChars: number;
  extraChars: number;
  missedChars: number;
}

/** A test's speed and accuracy. */
export interface TestNumbers {
  wpm: number;
  raw: number;
  accuracy: number;
}

/**
 * Rounds to two decimals, as every stored number is.
 * @param value - A number before rounding
 * @returns The value to two decimals
 */
function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Counts a test's characters word by word, as the typing-engine skill defines them.
 * @param words - The words shown, in order
 * @param typed - What was typed for each word, from the first, where the last entry is the word the test ended on
 * @returns The correct, incorrect, extra and missed counts
 */
export function countChars(words: readonly string[], typed: readonly string[]): CharCounts {
  const counts: CharCounts = { correctChars: 0, incorrectChars: 0, extraChars: 0, missedChars: 0 };
  typed.forEach((attempt, i) => {
    const word = words[i] ?? '';
    // Every word but the last was moved past, so its untyped letters are missed and, typed fully right, its space counts.
    const movedPast = i < typed.length - 1;
    for (let j = 0; j < Math.min(attempt.length, word.length); j++) {
      if (attempt[j] === word[j]) counts.correctChars++;
      else counts.incorrectChars++;
    }
    counts.extraChars += Math.max(0, attempt.length - word.length);
    if (movedPast) {
      counts.missedChars += Math.max(0, word.length - attempt.length);
      if (attempt === word) counts.correctChars++;
    }
  });
  return counts;
}

/**
 * Works out wpm, raw and accuracy with the server's formulas, each to two decimals.
 * @param counts - The four character counts and the typing time
 * @returns The numbers, all 0 for a test with no time or nothing typed
 */
export function testNumbers(counts: CharCounts & { durationMs: number }): TestNumbers {
  const minutes = counts.durationMs / 60_000;
  const typed = counts.correctChars + counts.incorrectChars + counts.extraChars;
  const all = typed + counts.missedChars;
  return {
    wpm: minutes > 0 ? round2(counts.correctChars / 5 / minutes) : 0,
    raw: minutes > 0 ? round2(typed / 5 / minutes) : 0,
    accuracy: all > 0 ? round2((100 * counts.correctChars) / all) : 0,
  };
}

/**
 * Works out consistency from the raw speed in each second: 100 less the spread as a share of the mean, never below 0.
 * @param rawPerSecond - The raw wpm of each second of typing, paused time left out
 * @returns 0 to 100 to two decimals, and 0 when the mean is 0
 */
export function consistency(rawPerSecond: readonly number[]): number {
  if (rawPerSecond.length === 0) return 0;
  const mean = rawPerSecond.reduce((sum, value) => sum + value, 0) / rawPerSecond.length;
  if (mean <= 0) return 0;
  const variance = rawPerSecond.reduce((sum, value) => sum + (value - mean) ** 2, 0) / rawPerSecond.length;
  return round2(Math.max(0, 100 * (1 - Math.sqrt(variance) / mean)));
}

/**
 * Whether a value can be a count.
 * @param value - The value
 * @returns True for a whole number at least 0
 */
function isCount(value: number): boolean {
  return Number.isInteger(value) && value >= 0;
}

/**
 * Runs the server's plausibility checks on the device, which a guest's result follows too.
 * @param input - The finished test
 * @returns Whether the server should accept it, so a test it would refuse is never sent
 */
export function isPlausible(input: TestInput): boolean {
  if (!LENGTHS[input.mode].includes(input.length)) return false;
  const fits =
    input.mode === 'time'
      ? Math.abs(input.durationMs - input.length * 1000) <= TIME_TEST_SLACK_MS
      : input.durationMs >= WORDS_TEST_MS.min && input.durationMs <= WORDS_TEST_MS.max;
  if (!fits) return false;
  const counts = [input.correctChars, input.incorrectChars, input.extraChars, input.missedChars];
  if (!counts.every(isCount) || !Number.isInteger(input.durationMs)) return false;
  const typed = input.correctChars + input.incorrectChars + input.extraChars;
  if (typed === 0) return false;
  const { wpm, raw } = testNumbers(input);
  if (wpm > MAX_WPM || raw > MAX_RAW) return false;
  if (!(input.consistency >= 0 && input.consistency <= 100)) return false;
  let presses = 0;
  for (const [pressed, missed] of Object.values(input.keyCounts)) {
    if (!isCount(pressed) || !isCount(missed) || missed > pressed) return false;
    presses += pressed;
  }
  // Extra characters have no expected character to count a press under, so presses only cover the rest.
  return presses >= input.correctChars + input.incorrectChars;
}
