import { useEffect, useState } from 'react';

import { readAccount, usePlayer } from '../store/player';

import { toUserMessage } from '../lib/api';

import type { Shop } from '../types/api';

interface ShopLoad {
  shop: Shop | null;
  error: string | null;
}

interface UseShopResult extends ShopLoad {
  retry: () => void;
}

export function useShop(): UseShopResult {
  const metCount = usePlayer((state) => state.cats.length);
  const [load, setLoad] = useState<ShopLoad>({ shop: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoad((current) => ({ ...current, error: null }));
    readAccount<Shop>('/api/shop')
      .then((shop) => {
        if (!cancelled) setLoad({ shop, error: null });
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoad({ shop: null, error: toUserMessage(err, "The shop didn't load.") });
      });
    return () => {
      cancelled = true;
    };
  }, [metCount, attempt]);

  return { ...load, retry: () => setAttempt((count) => count + 1) };
}
