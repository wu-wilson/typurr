import { createSession, deleteBack, typeChar } from './session';
import { speedPoints } from './speed';

import { consistency, countChars } from '../../lib/typing';

import type { Session } from './session';
import type { SpeedPoint } from './speed';
import type { CharCounts } from '../../lib/typing';
import type { KeyCounts, TestKind } from '../../types/test';

/** Words kept ready past the caret in a time test, which keeps adding words ahead. */
const LOOKAHEAD = 80;

/** A finished test's counts and timing, before it's saved. */
export interface FinishedTest {
  counts: CharCounts;
  /** Typing time only, so a pause adds nothing. */
  durationMs: number;
  keyCounts: KeyCounts;
  consistency: number;
  points: SpeedPoint[];
}

/** One test in progress: its session and its clock, which counts typing time only. Times are `performance.now()`. */
export interface Engine {
  session: Session;
  /** Whether the first character has landed. */
  started: () => boolean;
  /** Types one character, answering whether it changed what's typed. */
  type: (char: string, now: number) => boolean;
  /** Deletes back a letter, or the word with `whole`, answering whether it changed what's typed. */
  back: (whole: boolean, now: number) => boolean;
  /** Notes a key that typed nothing, which still counts as a key for the idle limit. */
  touch: (now: number) => void;
  pause: (now: number) => void;
  resume: (now: number) => void;
  /** Typing time so far, never past a time test's length. */
  activeMs: (now: number) => number;
  /** Typing time since the last key. */
  idleMs: (now: number) => number;
  /** Whether the time ran out or the last word is done. */
  over: (now: number) => boolean;
  /** Net speed so far, with the first second counted whole, so the first letters never read as thousands. */
  liveWpm: (now: number) => number;
  finish: (now: number) => FinishedTest;
}

/**
 * Whether a words test is done.
 * @param session - The test's session
 * @returns True once the last word is typed right, or a space follows it
 */
function wordsDone({ words, typed }: Session): boolean {
  return typed.length > words.length || (typed.length === words.length && typed[typed.length - 1] === words[words.length - 1]);
}

/**
 * Starts a test, whose clock counts typing time only.
 * @param kind - The mode, length, punctuation and numbers
 * @param words - The words to show, all of them for a words test
 * @param more - Gives the next word, for a time test that keeps adding words ahead of the caret
 * @returns The engine, whose clock starts with the first character and stops while paused, and which refuses keys while
 *   paused and once the test is over
 */
export function createEngine(kind: TestKind, words: string[], more?: () => string): Engine {
  const session = createSession(words);
  const limit = kind.mode === 'time' ? kind.length * 1000 : Number.POSITIVE_INFINITY;
  let banked = 0;
  let since: number | null = null;
  let started = false;
  let lastKey = 0;
  let endedAt: number | null = null;

  const topUp = (): void => {
    while (more && session.words.length < session.typed.length + LOOKAHEAD) session.words.push(more());
  };
  const activeMs = (now: number): number => Math.min(limit, banked + (since === null ? 0 : now - since));
  const stopped = (): boolean => endedAt !== null || (started && since === null);
  topUp();

  return {
    session,
    started: () => started,
    type: (char, now) => {
      if (stopped() || (!started && char === ' ')) return false;
      if (!started) {
        started = true;
        since = now;
      }
      const at = activeMs(now);
      if (at >= limit) return false;
      const changed = typeChar(session, char, Math.floor(at / 1000));
      lastKey = at;
      topUp();
      if (kind.mode === 'words' && wordsDone(session)) endedAt = at;
      return changed;
    },
    back: (whole, now) => {
      if (stopped() || activeMs(now) >= limit) return false;
      lastKey = activeMs(now);
      return deleteBack(session, whole, Math.floor(lastKey / 1000));
    },
    touch: (now) => {
      if (since !== null) lastKey = activeMs(now);
    },
    pause: (now) => {
      if (since === null) return;
      banked = activeMs(now);
      since = null;
    },
    resume: (now) => {
      if (started && since === null && endedAt === null) since = now;
    },
    activeMs,
    idleMs: (now) => activeMs(now) - lastKey,
    over: (now) => endedAt !== null || activeMs(now) >= limit,
    liveWpm: (now) => {
      const minutes = Math.max(1000, activeMs(now)) / 60_000;
      return countChars(session.words, session.typed).correctChars / 5 / minutes;
    },
    finish: (now) => {
      const durationMs = endedAt ?? activeMs(now);
      since = null;
      banked = durationMs;
      const points = speedPoints(session.seconds, durationMs);
      return {
        // A space after a words test's last word moves past it, so its untyped letters count as missed, and the empty
        // word it opens counts nothing.
        counts: countChars(session.words, session.typed),
        durationMs,
        keyCounts: session.keyCounts,
        consistency: consistency(points.map((point) => point.raw)),
        points,
      };
    },
  };
}
