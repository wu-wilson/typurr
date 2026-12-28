import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation } from 'react-router';

import { screenName } from './useScreenName';

import { focusMain, isFocusLost } from '../lib/focus';

import { ANNOUNCE_DELAY_MS, FIREFOX } from '../constants/config';

import type { RefObject } from 'react';

export function useRouteChange(screen: string | null): RefObject<HTMLParagraphElement | null> {
  const { pathname } = useLocation();
  const lastScreen = useRef<string | null>(null);
  const regionRef = useRef<HTMLParagraphElement>(null);

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (FIREFOX) queueMicrotask(() => document.documentElement.getBoundingClientRect());
  }, [pathname]);

  useEffect(() => {
    const region = regionRef.current;
    if (!region || screen === null || lastScreen.current === screen) return;
    const first = lastScreen.current === null;
    lastScreen.current = screen;
    if (first) return;
    if (isFocusLost()) focusMain();
    region.textContent = '';
    const timer = window.setTimeout(() => {
      region.textContent = screenName();
    }, ANNOUNCE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [screen]);

  return regionRef;
}
