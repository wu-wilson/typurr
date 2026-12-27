import { useCallback, useEffect, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { readAccount, usePlayer } from '../store/player';

import { toUserMessage } from '../lib/api';

import type { ByRarity, Shop } from '../types/api';

interface ShopLoad {
  sub: string | null;
  shop: Shop | null;
  left: ByRarity | null;
  error: string | null;
}

interface UseShopResult extends Omit<ShopLoad, 'sub'> {
  retry: () => void;
}

const NOTHING: ShopLoad = { sub: null, shop: null, left: null, error: null };

export function useShop(): UseShopResult {
  const { sub, metCount } = usePlayer(useShallow((state) => ({ sub: state.sub, metCount: state.cats.length })));
  const [load, setLoad] = useState<ShopLoad>(NOTHING);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (sub === null) return;
    let cancelled = false;
    setLoad((current) => (current.sub === sub ? { ...current, left: null, error: null } : current));
    readAccount<Shop>('/api/shop')
      .then((shop) => {
        if (!cancelled) setLoad({ sub, shop, left: shop.left, error: null });
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoad({ sub, shop: null, left: null, error: toUserMessage(err, "The shop didn't load.") });
      });
    return () => {
      cancelled = true;
    };
  }, [sub, metCount, attempt]);

  const current = load.sub === sub ? load : NOTHING;
  const retry = useCallback(() => setAttempt((count) => count + 1), []);

  return { shop: current.shop, left: current.left, error: current.error, retry };
}
