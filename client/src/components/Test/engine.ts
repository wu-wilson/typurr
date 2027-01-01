import { createSession, deleteBack, typeChar } from './session';
import { speedPoints } from './speed';

import { consistency, countChars, wordsPerMinute } from '../../lib/typing';

import type { Session } from './session';
import type { SpeedPoint } from './speed';
import type { CharCounts } from '../../lib/typing';
import type { KeyCounts, TestKind } from '../../types/test';

const LOOKAHEAD = 80;
const MIN_LIVE_MS = 1000;

export interface FinishedTest {
  counts: CharCounts;
  durationMs: number;
  keyCounts: KeyCounts;
  consistency: number;
  points: SpeedPoint[];
}

export interface Engine {
  session: Session;
  type: (char: string, now: number) => boolean;
  back: (wholeWord: boolean, now: number) => boolean;
  touch: (now: number) => void;
  pause: (now: number) => void;
  resume: (now: number) => void;
  activeMs: (now: number) => number;
  idleMs: (now: number) => number;
  over: (now: number) => boolean;
  liveWpm: (now: number) => number;
  finish: (now: number) => FinishedTest;
}

function wordsDone({ words, typed }: Session): boolean {
  return typed.length > words.length || (typed.length === words.length && typed[typed.length - 1] === words[words.length - 1]);
}

export function createEngine(kind: TestKind, words: string[], nextWord?: () => string): Engine {
  const session = createSession(words);
  const limit = kind.mode === 'time' ? kind.length * 1000 : Number.POSITIVE_INFINITY;
  let banked = 0;
  let since: number | null = null;
  let lastKey = 0;
  let endedAt: number | null = null;

  const topUp = (): void => {
    while (nextWord && session.words.length < session.typed.length + LOOKAHEAD) session.words.push(nextWord());
  };
  const activeMs = (now: number): number => Math.min(limit, banked + (since === null ? 0 : now - since));
  const over = (now: number): boolean => endedAt !== null || activeMs(now) >= limit;
  topUp();

  return {
    session,
    type: (char, now) => {
      if (over(now) || (since === null && char === ' ')) return false;
      since ??= now;
      lastKey = activeMs(now);
      const changed = typeChar(session, char, Math.floor(lastKey / 1000));
      topUp();
      if (kind.mode === 'words' && wordsDone(session)) endedAt = lastKey;
      return changed;
    },
    back: (wholeWord, now) => {
      if (over(now)) return false;
      lastKey = activeMs(now);
      return deleteBack(session, wholeWord, Math.floor(lastKey / 1000));
    },
    touch: (now) => {
      lastKey = activeMs(now);
    },
    pause: (now) => {
      banked = activeMs(now);
      since = null;
    },
    resume: (now) => {
      since = now;
    },
    activeMs,
    idleMs: (now) => activeMs(now) - lastKey,
    over,
    liveWpm: (now) => {
      const { correctChars } = countChars(session.words, session.typed);
      return wordsPerMinute(correctChars, Math.max(MIN_LIVE_MS, activeMs(now)));
    },
    finish: (now) => {
      const durationMs = Math.round(endedAt ?? activeMs(now));
      const points = speedPoints(session.seconds, durationMs);
      return {
        counts: countChars(session.words, session.typed),
        durationMs,
        keyCounts: session.keyCounts,
        consistency: consistency(points.map((point) => point.raw)),
        points,
      };
    },
  };
}
