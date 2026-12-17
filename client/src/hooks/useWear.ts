import { useCallback } from 'react';
import { create } from 'zustand';

import { useLookWipe } from './useLookWipe';
import { usePlayer } from '../store/player';
import { useUi } from '../store/ui';

import type { WipeOrigin } from './useLookWipe';
import type { ChangeOutcome } from '../types/player';

/** The test screen's one line after a new look, like Wearing Soot. Miso is napping in the cafe. */
interface WearLine {
  /** The cat worn now. */
  cat: string;
  /** The cat worn before, where the last cat went. */
  previous: string;
}

interface WearLineState {
  /** The line to show the next time the test screen opens, or null once it's shown. */
  line: WearLine | null;
  /** Clears the line, after the first keystroke on the test. */
  clear: () => void;
}

/** The line the test screen shows once after a cat's page or a reveal changes the look, until the first keystroke. */
export const useWearLine = create<WearLineState>((set) => ({
  line: null,
  clear: () => set({ line: null }),
}));

// The line is about the account's look, so a sign in or out takes it down, and a guest's gray room never names a cat.
usePlayer.subscribe((state, before) => {
  if (state.sub !== before.sub) useWearLine.setState({ line: null });
});

/**
 * Wears a cat's look with the pixel wipe out from the cat, unless it's already previewed, and leaves the test its line.
 * @returns A function taking the cat and where its wipe starts, which resolves to how the wear went once the server answers
 */
export function useWear(): (catId: string, origin?: WipeOrigin | null) => Promise<ChangeOutcome> {
  const wipe = useLookWipe();

  return useCallback(
    async (catId, origin) => {
      const { worn, wear } = usePlayer.getState();
      const { previewCat, setPreviewCat } = useUi.getState();
      const shown = useWearLine.getState().line;
      // A chain of changes keeps the first cat's name as where the last cat went, and wearing that cat again clears it.
      const before = shown?.previous ?? worn;
      const line = before && before !== catId ? { cat: catId, previous: before } : null;
      useWearLine.setState({ line });
      const send = (): Promise<ChangeOutcome> => (worn === catId ? Promise.resolve({ ok: true }) : wear(catId));
      let outcome: ChangeOutcome;
      if (previewCat === catId) {
        // A look already previewed, as after a reveal, is already on screen, so there's nothing to wipe. It stays until the
        // server takes the wear, so a refused one leaves the screen as it was.
        outcome = await send();
        if (outcome.ok && useUi.getState().previewCat === catId) setPreviewCat(null);
      } else {
        outcome = await new Promise<ChangeOutcome>((resolve) => {
          wipe(() => {
            setPreviewCat(null);
            resolve(send());
          }, origin);
        });
      }
      // A stale wear's line went with its account, so nothing comes back for the one on screen now.
      if (!outcome.ok && outcome.reason !== 'stale' && useWearLine.getState().line === line) {
        // The line before may be from a wear that didn't save either, so it comes back only while it names the worn cat.
        useWearLine.setState({ line: shown?.cat === usePlayer.getState().worn ? shown : null });
      }
      return outcome;
    },
    [wipe],
  );
}
