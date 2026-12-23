import { useCallback } from 'react';
import { useNavigate } from 'react-router';

/**
 * How many of the visit's entries come before this one, as React Router counts them in the history state's `idx`.
 * @returns The count, which a replace keeps while it gives the entry a new key
 */
function entriesBefore(): number {
  const state: unknown = window.history.state;
  return typeof state === 'object' && state !== null && 'idx' in state && typeof state.idx === 'number' ? state.idx : 0;
}

/**
 * Goes back where the player came from, like a Back button.
 * @param fallback - Where to go when this is the first page of the visit, with nothing to go back to
 * @returns A function that goes back, the same one until the page changes
 */
export function useBack(fallback = '/'): () => void {
  const navigate = useNavigate();
  return useCallback(() => (entriesBefore() > 0 ? navigate(-1) : navigate(fallback)), [fallback, navigate]);
}
