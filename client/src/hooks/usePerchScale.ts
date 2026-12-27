import { useBreakpoint } from './useBreakpoint';

export function usePerchScale(): number {
  return useBreakpoint() === 'phone' ? 2 : 3;
}
