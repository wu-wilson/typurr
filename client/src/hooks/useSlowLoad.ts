import { useAfterDelay } from './useAfterDelay';

import { LOADING_DELAY_MS } from '../constants/config';

export function useSlowLoad(loading: boolean): boolean {
  return useAfterDelay(loading, LOADING_DELAY_MS);
}
