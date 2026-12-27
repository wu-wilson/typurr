import { useCallback, useState } from 'react';

import { wakeSounds } from './useSounds';
import { usePlayer } from '../store/player';

export type ShopBoxState =
  | { status: 'idle' }
  | { status: 'opening'; cat: string | null }
  | { status: 'failed' };

interface UseShopBoxResult {
  box: ShopBoxState;
  open: () => void;
  close: () => void;
}

const IDLE: ShopBoxState = { status: 'idle' };

export function useShopBox(): UseShopBoxResult {
  const sub = usePlayer((state) => state.sub);
  const [kept, setKept] = useState<{ sub: string | null; box: ShopBoxState }>({ sub, box: IDLE });
  if (kept.sub !== sub) setKept({ sub, box: IDLE });

  const settle = useCallback((box: ShopBoxState) => setKept((current) => ({ ...current, box })), []);

  const open = useCallback(() => {
    wakeSounds();
    settle({ status: 'opening', cat: null });
    void usePlayer
      .getState()
      .openBox('shop')
      .then((outcome) => {
        if (outcome.ok) settle({ status: 'opening', cat: outcome.cat.id });
        else if (outcome.reason !== 'stale') settle(outcome.reason === 'short' ? IDLE : { status: 'failed' });
      });
  }, [settle]);

  const close = useCallback(() => settle(IDLE), [settle]);
  return { box: kept.box, open, close };
}
