import { useCallback } from 'react';

import { useLookWipe } from './useLookWipe';
import { usePlayer } from '../store/player';
import { useUi } from '../store/ui';

import type { ScreenPoint } from '../lib/geometry';
import type { ChangeOutcome } from '../types/player';

/**
 * Wears a cat's look with the pixel wipe out from the cat, unless it's already previewed.
 * @returns A function taking the cat and where its wipe starts, which resolves to how the wear went once the server answers
 */
export function useWear(): (catId: string, origin?: ScreenPoint | null) => Promise<ChangeOutcome> {
  const wipe = useLookWipe();

  return useCallback(
    async (catId, origin) => {
      const { worn, wear } = usePlayer.getState();
      const { previewCat, setPreviewCat } = useUi.getState();
      const send = (): Promise<ChangeOutcome> => (worn === catId ? Promise.resolve({ ok: true }) : wear(catId));
      if (previewCat === catId) {
        // A look already previewed, as after a reveal, is already on screen, so there's nothing to wipe. It stays until the
        // server takes the wear, so a refused one leaves the screen as it was.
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
