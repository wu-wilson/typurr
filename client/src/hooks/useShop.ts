import { useState } from 'react';

import { useAccountRead } from './useAccountRead';
import { usePlayer } from '../store/player';

import type { Shop } from '../types/api';

interface UseShopResult {
  shop: Shop | null;
  error: string | null;
  retry: () => void;
}

export function useShop(): UseShopResult {
  const metCount = usePlayer((state) => state.cats.length);
  const [shop, setShop] = useState<Shop | null>(null);
  const { error, retry } = useAccountRead('/api/shop', [metCount], "The shop didn't load.", setShop);

  return { shop, error, retry };
}
