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
  const { answer: shop, error, retry } = useAccountRead<Shop>('/api/shop', [metCount], "The shop didn't load.");

  return { shop, error, retry };
}
