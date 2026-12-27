import { useLayoutEffect } from 'react';

import { usePlayer } from '../store/player';
import { useUi } from '../store/ui';

import { lookFor } from '../constants/themes';

export function useTheme(): void {
  const worn = usePlayer((state) => state.worn);
  const preview = useUi((state) => state.previewCat);
  const catId = preview ?? worn;

  useLayoutEffect(() => {
    const look = lookFor(catId);
    const root = document.documentElement.style;
    for (const [token, color] of Object.entries(look)) root.setProperty(`--${token}`, color);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', look.rail);
  }, [catId]);
}
