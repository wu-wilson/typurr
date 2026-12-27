import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { useBreakpoint } from './useBreakpoint';
import { usePlayer } from '../store/player';

type Launch = 'pending' | 'moving' | 'settled';

export function useCafeLaunch(): boolean {
  const navigate = useNavigate();
  const { pathname, key } = useLocation();
  const ready = usePlayer((state) => state.auth === 'signedIn' || state.auth === 'signedOut');
  const hasCats = usePlayer((state) => state.cats.length > 0);
  const phone = useBreakpoint() === 'phone';
  const [launch, setLaunch] = useState<Launch>('pending');
  const move = ready && phone && hasCats && key === 'default' && pathname === '/';
  if (launch === 'moving' && key !== 'default') setLaunch('settled');

  useEffect(() => {
    if (!ready || launch !== 'pending') return;
    setLaunch(move ? 'moving' : 'settled');
    if (move) navigate('/cafe', { replace: true });
  }, [launch, move, navigate, ready]);

  return launch === 'moving' || (launch === 'pending' && move);
}
