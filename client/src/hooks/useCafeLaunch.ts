import { useLayoutEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { useBreakpoint } from './useBreakpoint';
import { usePlayer } from '../store/player';

/**
 * Opens a phone with cats on the cafe at launch, while the Type tab still goes to `/`. Call once, from the app shell.
 * @returns True while the first page is on its way to the cafe, so the shell holds the routes back and Type never flashes by
 */
export function useCafeLaunch(): boolean {
  const navigate = useNavigate();
  // React Router names the first entry of a visit `default`, and the move replaces it with a new key.
  const { pathname, key } = useLocation();
  const ready = usePlayer((state) => state.auth !== 'loading');
  const hasCats = usePlayer((state) => state.cats.length > 0);
  const phone = useBreakpoint() === 'phone';
  const [launch, setLaunch] = useState<boolean | null>(null);
  // Only a fresh load at `/` moves, decided once as the account first loads, so a later sign in, a later visit to Type
  // or a reload of another page stays put. It replaces the entry, so Back never bounces to Type.
  const move = launch ?? (ready && phone && hasCats && key === 'default' && pathname === '/');

  useLayoutEffect(() => {
    if (!ready || launch !== null) return;
    setLaunch(move);
    if (move) navigate('/cafe', { replace: true });
  }, [launch, move, navigate, ready]);

  return move && key === 'default';
}
