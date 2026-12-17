import { useBreakpoint } from './useBreakpoint';

/**
 * The whole scale a cat outside the room stands at, on a card's edge, a pick card or a hairline: 3x, or 2x on a phone.
 * @returns Screen pixels per art pixel
 */
export function usePerchScale(): number {
  return useBreakpoint() === 'phone' ? 2 : 3;
}
