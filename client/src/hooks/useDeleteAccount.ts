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

let openPages = 0;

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
    openPages++;
    return () => {
      openPages--;
      useDeleteState.setState((current) => (current.phase === 'failed' ? { phase: 'idle' } : current));
    };
  }, []);

  const start = (): void => {
    const { sub, deleteAccount } = usePlayer.getState();
    const showGoneBeforePaint = (): void => flushSync(() => useDeleteState.setState({ sub: null, phase: 'gone' }));
    const settle = ({ failed }: { failed: boolean }): void =>
      useDeleteState.setState((current) => (current.sub === sub ? { phase: failed && openPages > 0 ? 'failed' : 'idle' } : current));
    useDeleteState.setState({ sub, phase: 'working' });
    void deleteAccount().then((outcome) => {
      if (outcome.ok) showGoneBeforePaint();
      else settle({ failed: outcome.reason !== 'stale' });
    });
  };

  return { phase, start, reset: () => useDeleteState.setState({ phase: 'idle' }) };
}
