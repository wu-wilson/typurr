import { useCallback, useEffect, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { readAccount, usePlayer } from '../store/player';

import { toUserMessage } from '../lib/api';

import type { ByRarity, Shop } from '../types/api';

/** A load of the shop for one account. Neither a shop nor an error means it's loading. */
interface ShopLoad {
  /** The account it's for, so another account never sees it. */
  sub: string | null;
  /** The last answer, kept while the shop loads again. */
  shop: Shop | null;
  /** Its count of the cats left, or null while the shop loads again, since a cat just met isn't in it. */
  left: ByRarity | null;
  /** Why it didn't load, in the player's words. */
  error: string | null;
}

/** Result of {@link useShop}. */
interface UseShopResult extends Omit<ShopLoad, 'sub'> {
  /** Loads again, after a load that didn't work. */
  retry: () => void;
}

const NOTHING: ShopLoad = { sub: null, shop: null, left: null, error: null };

/**
 * Loads the shop's cost, odds and cats left from `GET /api/shop`, and again each time a cat is met.
 * @returns The shop and its cats left, null for a guest, until a load answers and after one that didn't (whose odds and
 *   cats left may no longer hold), why it didn't load, and a retry
 */
export function useShop(): UseShopResult {
  const { sub, metCount } = usePlayer(useShallow((state) => ({ sub: state.sub, metCount: state.cats.length })));
  const [load, setLoad] = useState<ShopLoad>(NOTHING);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (sub === null) return;
    let cancelled = false;
    // A retry clears the error, so the column holds its shape while it loads.
    setLoad((current) => (current.sub === sub ? { ...current, left: null, error: null } : current));
    readAccount<Shop>('/api/shop')
      .then((shop) => {
        if (!cancelled) setLoad({ sub, shop, left: shop.left, error: null });
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoad({ sub, shop: null, left: null, error: toUserMessage(err, "Couldn't load the shop.") });
      });
    return () => {
      cancelled = true;
    };
  }, [sub, metCount, attempt]);

  const current = load.sub === sub ? load : NOTHING;
  const retry = useCallback(() => setAttempt((count) => count + 1), []);

  return { shop: current.shop, left: current.left, error: current.error, retry };
}
