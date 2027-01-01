import { useEffect, useState } from 'react';

import { usePlayer } from '../store/player';
import { useUi } from '../store/ui';

import { PRESS_OVER_MS } from '../constants/config';

import type { ChallengeNews } from '../types/challenge';

export function useIsNews(id: string): boolean {
  return usePlayer((state) => state.challengeNews.some((news) => news.id === id));
}

export function useNextNews(toldId: string | null): ChallengeNews | undefined {
  const next = usePlayer((state) => state.challengeNews.find((news) => news.id !== toldId));
  const held = useUi((state) => state.newsHolds > 0);
  const [shown, setShown] = useState(next);
  if (!held && shown !== next) setShown(next);
  return shown?.id === next?.id ? next : undefined;
}

export function useHoldNews(): void {
  const countNewsHold = useUi((state) => state.countNewsHold);

  useEffect(() => {
    countNewsHold(1);
    return () => {
      window.setTimeout(() => countNewsHold(-1), PRESS_OVER_MS);
    };
  }, [countNewsHold]);
}

export function useMarkSeen(shownId: string | null): void {
  const markSeen = usePlayer((state) => state.markSeen);

  useEffect(() => {
    if (shownId === null) return;
    const markOnceVisible = (): void => {
      if (document.visibilityState !== 'visible') return;
      document.removeEventListener('visibilitychange', markOnceVisible);
      void markSeen(shownId);
    };
    document.addEventListener('visibilitychange', markOnceVisible);
    markOnceVisible();
    return () => document.removeEventListener('visibilitychange', markOnceVisible);
  }, [shownId, markSeen]);
}
