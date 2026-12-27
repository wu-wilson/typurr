import { createSession, deleteBack, typeChar } from './session';
import { speedPoints } from './speed';

import { consistency, countChars } from '../../lib/typing';

import type { Session } from './session';
import type { SpeedPoint } from './speed';
import type { CharCounts } from '../../lib/typing';
import type { KeyCounts, TestKind } from '../../types/test';

const LOOKAHEAD = 80;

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
  back: (whole: boolean, now: number) => boolean;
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

export function createEngine(kind: TestKind, words: string[], more?: () => string): Engine {
  const session = createSession(words);
  const limit = kind.mode === 'time' ? kind.length * 1000 : Number.POSITIVE_INFINITY;
  let banked = 0;
  let since: number | null = null;
  let lastKey = 0;
  let endedAt: number | null = null;

  const topUp = (): void => {
    while (more && session.words.length < session.typed.length + LOOKAHEAD) session.words.push(more());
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
    back: (whole, now) => {
      if (over(now)) return false;
      lastKey = activeMs(now);
      return deleteBack(session, whole, Math.floor(lastKey / 1000));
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
      const minutes = Math.max(1000, activeMs(now)) / 60_000;
      return countChars(session.words, session.typed).correctChars / 5 / minutes;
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
