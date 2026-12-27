import { useCallback } from 'react';

import { useLookWipe } from './useLookWipe';
import { usePlayer } from '../store/player';
import { useUi } from '../store/ui';

import type { ScreenPoint } from '../lib/geometry';
import type { ChangeOutcome } from '../types/player';

export function useWear(): (catId: string, origin?: ScreenPoint | null) => Promise<ChangeOutcome> {
  const wipe = useLookWipe();

  return useCallback(
    async (catId, origin) => {
      const { worn, wear } = usePlayer.getState();
      const { previewCat, setPreviewCat } = useUi.getState();
      const send = (): Promise<ChangeOutcome> => (worn === catId ? Promise.resolve({ ok: true }) : wear(catId));
      const alreadyShown = previewCat === catId;
      if (alreadyShown) {
        const outcome = await send();
        if (outcome.ok && useUi.getState().previewCat === catId) setPreviewCat(null);
        return outcome;
      }
      return new Promise<ChangeOutcome>((resolve) => {
        wipe(() => {
          setPreviewCat(null);
          resolve(send());
        }, origin);
      });
    },
    [wipe],
  );
}
