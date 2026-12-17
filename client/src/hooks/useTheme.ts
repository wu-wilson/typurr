import { useLayoutEffect } from 'react';

import { usePlayer } from '../store/player';
import { useUi } from '../store/ui';

import { lookFor } from '../constants/themes';

/** Wears the worn cat's look on `:root`, or a previewed one while it's set. Call once, from the app shell. */
export function useTheme(): void {
  const worn = usePlayer((state) => state.worn);
  const preview = useUi((state) => state.previewCat);
  const catId = preview ?? worn;

  // Before paint, so a returning player never sees a frame of the gray look.
  useLayoutEffect(() => {
    const look = lookFor(catId);
    const root = document.documentElement.style;
    for (const [token, color] of Object.entries(look)) root.setProperty(`--${token}`, color);
    // A phone's browser bar matches the top bar.
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', look.rail);
  }, [catId]);
}
