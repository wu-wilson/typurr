import { useEffect, useState } from 'react';

import { useToday } from './useToday';
import { readAccount, usePlayer } from '../store/player';

import { toUserMessage } from '../lib/api';

import type { ChallengeLists, DoneChallenge, FinishedChallenge, ListedChallenge, SettledChallenge } from '../types/challenge';

interface KeptLists {
  sub: string | null;
  lists: ChallengeLists;
}

interface ListsLoad {
  lists: ChallengeLists | null;
  error: string | null;
}

interface UseChallengeListsResult extends ListsLoad {
  retry: () => void;
}

let kept: KeptLists | null = null;

usePlayer.subscribe((state, before) => {
  if (state.sub !== before.sub) kept = null;
});

function toFinished({ id, you, them }: DoneChallenge): FinishedChallenge {
  return { id, name: them.name, catId: them.catId, wpm: { you: you.wpm, them: them.wpm } };
}

export function moveOnceClosed(challenge: SettledChallenge): void {
  const { id, status } = challenge;
  if (!kept || status === 'open' || status === 'waiting' || status === 'own') return;
  const { yourTurn, waiting, finished } = kept.lists;
  const isAnother = (listed: ListedChallenge): boolean => listed.id !== id;
  if ([...yourTurn, ...waiting].every(isAnother)) return;
  kept.lists = { yourTurn: yourTurn.filter(isAnother), waiting: waiting.filter(isAnother), finished: status === 'done' ? [toFinished(challenge), ...finished] : finished };
}

export function useChallengeLists(): UseChallengeListsResult {
  const sub = usePlayer((state) => state.sub);
  const challengeNews = usePlayer((state) => state.challengeNews);
  const today = useToday();
  const [load, setLoad] = useState<ListsLoad>(() => ({ lists: kept?.sub === sub ? kept.lists : null, error: null }));
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoad((current) => ({ ...current, error: null }));
    readAccount<ChallengeLists>('/api/challenges')
      .then((lists) => {
        if (cancelled) return;
        kept = { sub, lists };
        usePlayer.getState().countTurns(sub, lists.yourTurn.length);
        setLoad({ lists, error: null });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        kept = null;
        setLoad({ lists: null, error: toUserMessage(err, "Your challenges didn't load.") });
      });
    return () => {
      cancelled = true;
    };
  }, [sub, challengeNews, today, attempt]);

  return { ...load, retry: () => setAttempt((count) => count + 1) };
}
