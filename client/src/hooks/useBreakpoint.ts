import { useMediaQuery } from './useMediaQuery';

import { DESKTOP_QUERY } from '../constants/layout';

/** The three widths the layout has: the couch, the desk, and past 1920px where the room steps up to 4x. */
type Breakpoint = 'phone' | 'desktop' | 'wide';

/**
 * Which of the layout's widths the viewport is, for the layout choices CSS can't make.
 * @returns `phone` below 768px, `wide` past 1920px, `desktop` between
 */
export function useBreakpoint(): Breakpoint {
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const wide = useMediaQuery('(min-width: 1921px)');
  if (wide) return 'wide';
  return desktop ? 'desktop' : 'phone';
}
