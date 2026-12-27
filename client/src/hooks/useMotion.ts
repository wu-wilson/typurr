import { useEffect } from 'react';

import { useMediaQuery } from './useMediaQuery';
import { usePlayer } from '../store/player';

export function useMotionSetting(): void {
  const setting = usePlayer((state) => state.reduceMotion);

  useEffect(() => {
    document.documentElement.dataset.motion = setting;
  }, [setting]);
}

export function useReducedMotion(): boolean {
  const setting = usePlayer((state) => state.reduceMotion);
  const device = useMediaQuery('(prefers-reduced-motion: reduce)');
  return setting === 'on' || (setting === 'device' && device);
}
