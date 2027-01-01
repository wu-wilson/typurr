import { useEffect, useState } from 'react';

import { moveOnceClosed } from './useChallengeLists';
import { answeredId, unsavedHere, usePlayer } from '../store/player';

import { ApiError, toUserMessage } from '../lib/api';

import type { Challenge } from '../types/challenge';

export type ChallengeLoad =
  | { status: 'loading' }
  | { status: 'loaded'; challenge: Challenge }
  | { status: 'failed'; error: string; retrying: boolean }
  | { status: 'signIn' }
  | { status: 'notFound' };

interface Reading {
  sub: string | null;
  attempt: number;
  load: ChallengeLoad;
}

interface UseChallengeResult {
  load: ChallengeLoad;
  retry: () => void;
}

function whyNotLoaded(err: unknown): ChallengeLoad {
  if (err instanceof ApiError && err.status === 401) return { status: 'signIn' };
  if (err instanceof ApiError && err.status === 404) return { status: 'notFound' };
  return { status: 'failed', error: toUserMessage(err, 'Give it another try in a moment.'), retrying: false };
}

export function useChallenge(id: string): UseChallengeResult {
  const sub = usePlayer((state) => state.sub);
  const answerUnsaved = usePlayer((state) => unsavedHere(state).some(({ answer }) => answer && answeredId(answer) === id));
  const [attempt, setAttempt] = useState(0);
  const [last, setLast] = useState<Reading | null>(null);

  useEffect(() => {
    const { answerSettled, readAccount } = usePlayer.getState();
    let cancelled = false;
    const settle = (load: ChallengeLoad): void => {
      if (!cancelled) setLast({ sub, attempt, load });
    };
    answerSettled(id)
      .then(() => readAccount<Challenge>(`/api/challenges/${encodeURIComponent(id)}`))
      .then(async (challenge) => {
        if (sub !== null && challenge.status === 'taken') await readAccount('/api/me').catch(() => undefined);
        moveOnceClosed(challenge);
        settle({ status: 'loaded', challenge });
      })
      .catch((err: unknown) => settle(whyNotLoaded(err)));
    return () => {
      cancelled = true;
    };
  }, [id, sub, answerUnsaved, attempt]);

  let load: ChallengeLoad = last?.sub === sub ? last.load : { status: 'loading' };
  if (load.status === 'failed' && last?.attempt !== attempt) load = { ...load, retrying: true };

  return { load, retry: () => setAttempt((count) => count + 1) };
}
