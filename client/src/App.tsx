import React, { useEffect, useRef } from 'react';
import { Route, Routes, useLocation } from 'react-router';

import { AboutScreen } from './components/About/AboutScreen';
import { AccountScreen } from './components/Account/AccountScreen';
import { CafeRoute } from './components/Cafe/CafeRoute';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { LoadingLine } from './components/common/LoadingLine';
import { NotFound } from './components/common/NotFound';
import { GiftReveal } from './components/Reveal/GiftReveal';
import { SettingsScreen } from './components/Settings/SettingsScreen';
import { ShopScreen } from './components/Shop/ShopScreen';
import { SignInFlow } from './components/SignIn/SignInFlow';
import { StatsScreen } from './components/Stats/StatsScreen';
import { TestScreen } from './components/Test/TestScreen';

import { useBreakpoint } from './hooks/useBreakpoint';
import { useCafeLaunch } from './hooks/useCafeLaunch';
import { useEscapeKey } from './hooks/useEscape';
import { useMotionSetting } from './hooks/useMotion';
import { useRouteChange } from './hooks/useRouteChange';
import { useScrollbarWidth } from './hooks/useScrollbarWidth';
import { useTheme } from './hooks/useTheme';
import { usePlayer } from './store/player';
import { useUi } from './store/ui';

import { focusMain, isFocusLost } from './lib/focus';

/**
 * The app shell: what every page shares, like the look, Esc and sign in, around the routed screens.
 * @returns The route's screen once the player's data is in, any gift's reveal over it, and the live region that names
 *   each new screen
 */
export const App: React.FC = () => {
  const { key } = useLocation();
  const ready = usePlayer((state) => state.auth !== 'loading');
  const closeMenu = useUi((state) => state.closeMenu);
  const phone = useBreakpoint() === 'phone';
  const launching = useCafeLaunch();
  const regionRef = useRouteChange(ready && !launching);
  useTheme();
  useMotionSetting();
  useScrollbarWidth();
  useEscapeKey();

  // The account menu closes on any navigation, even to the page it's on, and when the layout switches, which swaps its
  // dropdown and its sheet.
  useEffect(() => {
    closeMenu();
  }, [key, phone, closeMenu]);

  // A layout switch that took the focused control with it leaves focus on `main`, after the screens have placed any
  // focus they can place better, like the bars' same control or the test's input.
  const lastPhone = useRef(phone);
  useEffect(() => {
    if (lastPhone.current === phone) return;
    lastPhone.current = phone;
    if (isFocusLost()) focusMain();
  }, [phone]);

  return (
    <>
      {/* A slow first answer from the server shows a line after a second, so the page is never blank for long. */}
      {!ready && <LoadingLine className="flex min-h-dvh items-center justify-center">Waking everyone up</LoadingLine>}
      {/* The screens wait for the player's data, so a returning player never sees a first visit flash by, and for the
          launch, which opens the cafe on a phone with cats. A gift's reveal opens from a screen, and breaks like one. */}
      {ready && !launching && (
        <ErrorBoundary resetKey={key}>
          <Routes>
            <Route path="/" element={<TestScreen />} />
            <Route path="/cafe/:cat?" element={<CafeRoute />} />
            <Route path="/shop" element={<ShopScreen />} />
            <Route path="/stats" element={<StatsScreen />} />
            <Route path="/settings" element={<SettingsScreen />} />
            <Route path="/account" element={<AccountScreen />} />
            <Route path="/about" element={<AboutScreen />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          <GiftReveal />
        </ErrorBoundary>
      )}
      {ready && <SignInFlow />}
      <p ref={regionRef} aria-live="polite" className="sr-only" />
    </>
  );
};
