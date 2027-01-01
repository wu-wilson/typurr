import { useEffect, useEffectEvent } from 'react';

import { usePlayer } from '../store/player';

import { isCharacterKey, reachesPage } from '../lib/focus';

export function useNextTestKeys(onNext: () => void): void {
  const quickRestart = usePlayer((state) => state.settings.quickRestart);

  const handleKeyDown = useEffectEvent((event: KeyboardEvent): void => {
    if (!reachesPage(event)) return;
    if (isCharacterKey(event)) event.preventDefault();
    const tab = event.key === 'Tab' && !event.shiftKey && quickRestart === 'tab';
    if (!tab && event.key !== 'Enter') return;
    event.preventDefault();
    onNext();
  });

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
}
