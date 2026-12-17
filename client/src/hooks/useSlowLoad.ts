import { useAfterDelay } from './useAfterDelay';

import { LOADING_DELAY_MS } from '../constants/config';

/**
 * Whether a load has stayed in flight for `LOADING_DELAY_MS`, so its loading line never flashes on a fast load.
 * @param loading - True while the load is in flight
 * @returns True once `loading` has stayed true for the delay, and false again as soon as it ends
 */
export function useSlowLoad(loading: boolean): boolean {
  return useAfterDelay(loading, LOADING_DELAY_MS);
}
