import { useCallback, useState } from 'react';

import { wakeSounds } from './useSounds';
import { usePlayer } from '../store/player';

/** Where a shop box stands: on the shelf, opening in the reveal, or back on the shelf after it didn't open. */
export type ShopBoxState =
  | { status: 'idle' }
  /** The reveal is open, with the cat once it's known. */
  | { status: 'opening'; cat: string | null }
  /** The box didn't open. Try again sends the same key, so it never charges twice. */
  | { status: 'failed' };

/** Result of {@link useShopBox}. */
interface UseShopBoxResult {
  box: ShopBoxState;
  /** Opens a box for kibble: the reveal opens at once and the box wiggles until its cat is known. */
  open: () => void;
  /** Closes the reveal once the player has chosen a look. */
  close: () => void;
}

const IDLE: ShopBoxState = { status: 'idle' };

/**
 * Opens shop boxes for the account that opened them, so another account, or none, closes the reveal.
 * @returns The box's state and the ways to open and close it
 */
export function useShopBox(): UseShopBoxResult {
  const sub = usePlayer((state) => state.sub);
  const [kept, setKept] = useState<{ sub: string | null; box: ShopBoxState }>({ sub, box: IDLE });
  if (kept.sub !== sub) setKept({ sub, box: IDLE });

  const settle = useCallback((box: ShopBoxState) => setKept((current) => ({ ...current, box })), []);

  const open = useCallback(() => {
    wakeSounds();
    settle({ status: 'opening', cat: null });
    usePlayer
      .getState()
      .openBox('shop')
      .catch(() => null)
      // A box that didn't open says so in place. Too little kibble closes the reveal quietly, since the store already
      // took the server's balance and the shop shows what's missing, and a stale answer changes nothing.
      .then((outcome) => {
        if (outcome?.ok) settle({ status: 'opening', cat: outcome.cat.id });
        else if (outcome?.reason !== 'stale') settle(outcome?.reason === 'short' ? IDLE : { status: 'failed' });
      });
  }, [settle]);

  const close = useCallback(() => settle(IDLE), [settle]);
  return { box: kept.box, open, close };
}
