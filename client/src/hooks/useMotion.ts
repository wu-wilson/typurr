import { useEffect } from 'react';

import { useMediaQuery } from './useMediaQuery';
import { useDevice } from '../store/device';

export function useMotionSetting(): void {
  const setting = useDevice((state) => state.reduceMotion);

  useEffect(() => {
    document.documentElement.dataset.motion = setting;
  }, [setting]);
}

export function useReducedMotion(): boolean {
  const setting = useDevice((state) => state.reduceMotion);
  const device = useMediaQuery('(prefers-reduced-motion: reduce)');
  return setting === 'on' || (setting === 'device' && device);
}
