import { useState } from 'react';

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
  const [box, setBox] = useState<ShopBoxState>(IDLE);

  const open = (): void => {
    wakeSounds();
    setBox({ status: 'opening', cat: null });
    void usePlayer
      .getState()
      .openBox('shop')
      .then((outcome) => {
        if (outcome.ok) setBox({ status: 'opening', cat: outcome.cat.id });
        else setBox(outcome.reason === 'failed' ? { status: 'failed' } : IDLE);
      });
  };

  return { box, open, close: () => setBox(IDLE) };
}
