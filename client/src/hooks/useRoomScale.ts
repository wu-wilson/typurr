import { useBreakpoint } from './useBreakpoint';
import { useMediaQuery } from './useMediaQuery';

const ROOM_3X_QUERY = '(min-width: 1280px)';

export function useRoomScale(): number {
  const breakpoint = useBreakpoint();
  const step = useMediaQuery(ROOM_3X_QUERY);
  if (breakpoint === 'wide') return 4;
  return step ? 3 : 2;
}
