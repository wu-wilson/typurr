import { useMediaQuery } from './useMediaQuery';

export function useTouch(): boolean {
  return useMediaQuery('(pointer: coarse)');
}
