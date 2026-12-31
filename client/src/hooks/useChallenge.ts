import { useEffect, useState } from 'react';

import { moveOnceClosed } from './useChallengeLists';
import { useIsNews } from './useChallengeNews';
import { readAccount, unsavedHere, usePlayer } from '../store/player';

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
  const answerUnsaved = usePlayer((state) => unsavedHere(state).some(({ answer }) => answer && ('id' in answer ? answer.id : answer.rematchOf) === id));
  const [attempt, setAttempt] = useState(0);
  const [last, setLast] = useState<Reading | null>(null);
  const isNews = useIsNews(id);
  const [wasNews, setWasNews] = useState(isNews);
  if (isNews && !wasNews) setWasNews(true);

  useEffect(() => {
    let cancelled = false;
    const settle = (load: ChallengeLoad): void => {
      if (!cancelled) setLast({ sub, attempt, load });
    };
    readAccount<Challenge>(`/api/challenges/${encodeURIComponent(id)}`)
      .then((challenge) => {
        moveOnceClosed(challenge);
        settle({ status: 'loaded', challenge });
      })
      .catch((err: unknown) => settle(whyNotLoaded(err)));
    return () => {
      cancelled = true;
    };
  }, [id, sub, answerUnsaved, wasNews, attempt]);

  let load: ChallengeLoad = last?.sub === sub ? last.load : { status: 'loading' };
  if (load.status === 'failed' && last?.attempt !== attempt) load = { ...load, retrying: true };

  return { load, retry: () => setAttempt((count) => count + 1) };
}
