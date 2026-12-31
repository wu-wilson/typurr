import { useEffect } from 'react';

import { usePlayer } from '../store/player';

export function useIsNews(id: string): boolean {
  return usePlayer((state) => state.challengeNews.some((news) => news.id === id));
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
