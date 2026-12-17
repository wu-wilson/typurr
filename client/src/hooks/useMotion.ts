import { useEffect } from 'react';

import { useMediaQuery } from './useMediaQuery';
import { usePlayer } from '../store/player';

/** Writes the Reduce motion setting to `<html data-motion>` for index.css. Call once, from the app shell. */
export function useMotionSetting(): void {
  const setting = usePlayer((state) => state.reduceMotion);

  useEffect(() => {
    document.documentElement.dataset.motion = setting;
  }, [setting]);
}

/**
 * Whether motion should hold still, for motion that CSS can't reach, like a cat sliding across the floor.
 * @returns True when Reduce motion is on, or set to Device on a device that asks for less motion
 */
export function useReducedMotion(): boolean {
  const setting = usePlayer((state) => state.reduceMotion);
  const device = useMediaQuery('(prefers-reduced-motion: reduce)');
  return setting === 'on' || (setting === 'device' && device);
}
