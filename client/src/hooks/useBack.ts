import { useCallback } from 'react';
import { useNavigate } from 'react-router';

export function routerEntryIndex(): number {
  const state: unknown = window.history.state;
  return typeof state === 'object' && state !== null && 'idx' in state && typeof state.idx === 'number' ? state.idx : 0;
}

export function useBack(fallback = '/'): () => void {
  const navigate = useNavigate();
  return useCallback(() => (routerEntryIndex() > 0 ? navigate(-1) : navigate(fallback)), [fallback, navigate]);
}
