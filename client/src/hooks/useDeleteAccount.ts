import { useEffect } from 'react';
import { flushSync } from 'react-dom';
import { create } from 'zustand';

import { usePlayer } from '../store/player';

/** Where deleting the account stands: not started, sending, refused or unreachable, or done. */
export type DeletePhase = 'idle' | 'working' | 'failed' | 'gone';

/** The last delete: the account on screen when it started, and where it stands. */
interface DeleteState {
  sub: string | null;
  phase: DeletePhase;
}

/** Kept apart from the page, so a delete still on its way, or done, shows whenever the page opens. */
const useDeleteState = create<DeleteState>(() => ({ sub: null, phase: 'idle' }));

/** How many Account pages are open to show a failure. */
let pages = 0;

// Another account or a guest starts from not started, so a delete still on its way then settles only as done.
usePlayer.subscribe((state, before) => {
  if (state.sub !== before.sub) useDeleteState.setState({ sub: state.sub, phase: 'idle' });
});

/** Result of {@link useDeleteAccount}. */
interface UseDeleteAccountResult {
  phase: DeletePhase;
  /** Deletes the account. A refusal, or a delete that never reached the server, changes nothing. */
  start: () => void;
  /** Back to not started, as Keep my account does. */
  reset: () => void;
}

/**
 * Deletes the account in one request, leading to the account deleted page, or to a failure that changed nothing.
 * @returns The phase, which outlives the page, so the page opened again shows a delete still on its way, or done, while
 *   a failure shows only on a page open when it comes and goes with it, then the delete and the reset
 */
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
    // An answer settles the delete of the account that asked, never one another account started since, and a failure
    // with no page open to say so leaves it not started.
    const settle = (failed: boolean): void =>
      useDeleteState.setState((current) => (current.sub === sub ? { phase: failed && pages > 0 ? 'failed' : 'idle' } : current));
    useDeleteState.setState({ sub, phase: 'working' });
    deleteAccount()
      .then((outcome) => {
        // The store already shows a guest, so the deleted page takes over before a frame paints the sign in page. It
        // shows even when another tab signed out meanwhile, and stays until an account signs in.
        if (outcome.ok) flushSync(() => useDeleteState.setState({ sub: null, phase: 'gone' }));
        else settle(outcome.reason !== 'stale');
      })
      .catch(() => settle(true));
  };

  return { phase, start, reset: () => useDeleteState.setState({ phase: 'idle' }) };
}
