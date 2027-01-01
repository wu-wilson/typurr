import { useState } from 'react';

import { useAccountRead } from './useAccountRead';
import { useToday } from './useToday';
import { usePlayer } from '../store/player';

import type { ChallengeLists, DoneChallenge, FinishedChallenge, ListedChallenge, SettledChallenge } from '../types/challenge';

interface KeptLists {
  sub: string | null;
  lists: ChallengeLists;
}

interface UseChallengeListsResult {
  lists: ChallengeLists | null;
  error: string | null;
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
  const [lists, setLists] = useState(() => (kept?.sub === sub ? kept.lists : null));
  const { error, retry } = useAccountRead<ChallengeLists>('/api/challenges', [challengeNews, today], "Your challenges didn't load.", (answer) => {
    kept = answer && { sub, lists: answer };
    if (answer) usePlayer.getState().countTurns(sub, answer.yourTurn.length);
    setLists(answer);
  });

  return { lists, error, retry };
}
