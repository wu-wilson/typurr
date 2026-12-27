import { useMediaQuery } from './useMediaQuery';

import { DESKTOP_QUERY } from '../constants/layout';

type Breakpoint = 'phone' | 'desktop' | 'wide';

export function useBreakpoint(): Breakpoint {
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const wide = useMediaQuery('(min-width: 1921px)');
  if (wide) return 'wide';
  return desktop ? 'desktop' : 'phone';
}
