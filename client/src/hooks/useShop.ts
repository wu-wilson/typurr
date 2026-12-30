import { useCallback, useEffect, useState } from 'react';

import { readAccount, usePlayer } from '../store/player';

import { toUserMessage } from '../lib/api';

import type { ByRarity, Shop } from '../types/api';

interface ShopLoad {
  shop: Shop | null;
  left: ByRarity | null;
  error: string | null;
}

interface UseShopResult extends ShopLoad {
  retry: () => void;
}

export function useShop(): UseShopResult {
  const metCount = usePlayer((state) => state.cats.length);
  const [load, setLoad] = useState<ShopLoad>({ shop: null, left: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoad((current) => ({ ...current, left: null, error: null }));
    readAccount<Shop>('/api/shop')
      .then((shop) => {
        if (!cancelled) setLoad({ shop, left: shop.left, error: null });
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoad({ shop: null, left: null, error: toUserMessage(err, "The shop didn't load.") });
      });
    return () => {
      cancelled = true;
    };
  }, [metCount, attempt]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);

  return { ...load, retry };
}
