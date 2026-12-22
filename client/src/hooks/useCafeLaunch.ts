import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { useBreakpoint } from './useBreakpoint';
import { usePlayer } from '../store/player';

/** Where the launch stands: not decided yet, on its way to the cafe, or settled, moved or not. */
type Launch = 'pending' | 'moving' | 'settled';

/**
 * Opens a phone with cats on the cafe at launch, while the Type tab still goes to `/`. Call once, from the app shell.
 * @returns True while the first page is on its way to the cafe, so the shell holds the routes back and Type never flashes by
 */
export function useCafeLaunch(): boolean {
  const navigate = useNavigate();
  // React Router names the first entry of a visit `default`, and the move replaces it with a new key.
  const { pathname, key } = useLocation();
  const ready = usePlayer((state) => state.auth === 'signedIn' || state.auth === 'signedOut');
  const hasCats = usePlayer((state) => state.cats.length > 0);
  const phone = useBreakpoint() === 'phone';
  const [launch, setLaunch] = useState<Launch>('pending');
  // Only a fresh load at `/` moves, decided once as the account first loads, so a later sign in, a later visit to Type
  // or a reload of another page stays put. It replaces the entry, so Back never bounces to Type.
  const move = ready && phone && hasCats && key === 'default' && pathname === '/';
  // The move has landed once the entry has a key of its own. A fragment's entry is named `default` too, so the routes
  // are held back only until then, never again.
  if (launch === 'moving' && key !== 'default') setLaunch('settled');

  // Not a layout effect, since an account that's in before the first render would move ahead of the router, which listens
  // for moves from a layout effect of its own, and the routes would be held back for good.
  useEffect(() => {
    if (!ready || launch !== 'pending') return;
    setLaunch(move ? 'moving' : 'settled');
    if (move) navigate('/cafe', { replace: true });
  }, [launch, move, navigate, ready]);

  return launch === 'moving' || (launch === 'pending' && move);
}
