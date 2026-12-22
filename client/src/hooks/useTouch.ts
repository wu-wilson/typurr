import { useMediaQuery } from './useMediaQuery';

/**
 * Whether the main pointer is a finger, for the words and focus a touch screen needs, like Tap rather than Click.
 * @returns True while the primary pointer is coarse, as on a phone or a tablet
 */
export function useTouch(): boolean {
  return useMediaQuery('(pointer: coarse)');
}
