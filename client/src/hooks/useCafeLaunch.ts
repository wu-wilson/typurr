import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { useBreakpoint } from './useBreakpoint';
import { usePlayer } from '../store/player';

const ROUTER_FIRST_ENTRY_KEY = 'default';

type Launch = 'pending' | 'moving' | 'settled';

export function useCafeLaunch(): boolean {
  const navigate = useNavigate();
  const { pathname, key } = useLocation();
  const ready = usePlayer((state) => state.auth === 'signedIn' || state.auth === 'signedOut');
  const hasCats = usePlayer((state) => state.cats.length > 0);
  const onFirstEntry = key === ROUTER_FIRST_ENTRY_KEY;
  const phone = useBreakpoint() === 'phone';
  const [launch, setLaunch] = useState<Launch>('pending');
  const opensOnCafe = ready && phone && hasCats && onFirstEntry && pathname === '/';
  if (launch === 'moving' && !onFirstEntry) setLaunch('settled');

  useEffect(() => {
    if (!ready || launch !== 'pending') return;
    setLaunch(opensOnCafe ? 'moving' : 'settled');
    if (opensOnCafe) navigate('/cafe', { replace: true });
  }, [launch, opensOnCafe, navigate, ready]);

  return launch === 'moving' || (launch === 'pending' && opensOnCafe);
}
