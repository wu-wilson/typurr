import { useBreakpoint } from './useBreakpoint';
import { useMediaQuery } from './useMediaQuery';

/** Where the room steps up from 2x to 3x. Past 1920px it steps up to 4x. */
const ROOM_3X_QUERY = '(min-width: 1280px)';

/**
 * The whole number scale the room draws at on this screen, one for the whole room.
 * @returns Screen pixels per art pixel: 2 below a 1280px window and on phones, 3 to 1920px and 4 past it
 */
export function useRoomScale(): number {
  const breakpoint = useBreakpoint();
  const step = useMediaQuery(ROOM_3X_QUERY);
  if (breakpoint === 'wide') return 4;
  return step ? 3 : 2;
}
