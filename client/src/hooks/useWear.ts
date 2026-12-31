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
      const { sub, worn, wear } = usePlayer.getState();
      const { previewCat, setPreviewCat } = useUi.getState();
      const send = async (): Promise<ChangeOutcome> => {
        if (worn === catId) return { ok: true };
        const switched = usePlayer.getState().sub !== sub;
        return switched ? { ok: false, reason: 'stale' } : wear(catId);
      };
      if (previewCat === catId) {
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
