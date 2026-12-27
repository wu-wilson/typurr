import { useEffect } from 'react';
import { flushSync } from 'react-dom';
import { create } from 'zustand';

import { usePlayer } from '../store/player';

export type DeletePhase = 'idle' | 'working' | 'failed' | 'gone';

interface DeleteState {
  sub: string | null;
  phase: DeletePhase;
}

const useDeleteState = create<DeleteState>(() => ({ sub: null, phase: 'idle' }));

let pages = 0;

usePlayer.subscribe((state, before) => {
  if (state.sub !== before.sub) useDeleteState.setState({ sub: state.sub, phase: 'idle' });
});

interface UseDeleteAccountResult {
  phase: DeletePhase;
  start: () => void;
  reset: () => void;
}

export function useDeleteAccount(): UseDeleteAccountResult {
  const phase = useDeleteState((state) => state.phase);

  useEffect(() => {
    pages++;
    return () => {
      pages--;
      useDeleteState.setState((current) => (current.phase === 'failed' ? { phase: 'idle' } : current));
    };
  }, []);

  const start = (): void => {
    const { sub, deleteAccount } = usePlayer.getState();
    const settle = (failed: boolean): void =>
      useDeleteState.setState((current) => (current.sub === sub ? { phase: failed && pages > 0 ? 'failed' : 'idle' } : current));
    useDeleteState.setState({ sub, phase: 'working' });
    void deleteAccount().then((outcome) => {
      if (outcome.ok) flushSync(() => useDeleteState.setState({ sub: null, phase: 'gone' }));
      else settle(outcome.reason !== 'stale');
    });
  };

  return { phase, start, reset: () => useDeleteState.setState({ phase: 'idle' }) };
}
