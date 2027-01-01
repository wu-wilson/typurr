import React, { useEffect, useRef } from 'react';
import { Route, Routes, useLocation, useMatch } from 'react-router';

import { AboutScreen } from './components/About/AboutScreen';
import { AccountScreen } from './components/Account/AccountScreen';
import { CafeRoute } from './components/Cafe/CafeRoute';
import { ChallengeScreen } from './components/Challenge/ChallengeScreen';
import { ChallengesScreen } from './components/Challenges/ChallengesScreen';
import { Broken } from './components/common/Broken';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { LoadingLine } from './components/common/LoadingLine';
import { NotFound } from './components/common/NotFound';
import { PageLayout } from './components/common/PageLayout';
import { CHALLENGE_PATH } from './components/common/places';
import { Unreachable } from './components/common/Unreachable';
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
import { useSounds } from './hooks/useSounds';
import { useTheme } from './hooks/useTheme';
import { usePlayer } from './store/player';
import { useUi } from './store/ui';

import { focusMain, isFocusLost } from './lib/focus';

export const App: React.FC = () => {
  const { key, pathname } = useLocation();
  const onChallenge = useMatch(CHALLENGE_PATH) !== null;
  const auth = usePlayer((state) => state.auth);
  const ready = auth === 'signedIn' || auth === 'signedOut';
  const closeMenu = useUi((state) => state.closeMenu);
  const phone = useBreakpoint() === 'phone';
  const launching = useCafeLaunch();
  let screen: string | null = null;
  if (auth === 'unreachable') screen = auth;
  else if (ready && !launching) screen = pathname;
  const regionRef = useRouteChange(screen);
  useTheme();
  useMotionSetting();
  useSounds();
  useScrollbarWidth();
  useEscapeKey(ready);

  useEffect(() => {
    closeMenu();
  }, [key, phone, closeMenu]);

  const lastPhone = useRef(phone);
  useEffect(() => {
    if (lastPhone.current === phone) return;
    lastPhone.current = phone;
    if (isFocusLost()) focusMain();
  }, [phone]);

  return (
    <>
      {onChallenge && <meta name="robots" content="noindex" />}
      {auth === 'loading' && <LoadingLine className="flex min-h-dvh items-center justify-center">Waking everyone up</LoadingLine>}
      {auth === 'unreachable' && <Unreachable />}
      {ready && !launching && (
        <ErrorBoundary
          resetKey={key}
          fallback={
            <PageLayout title="Something broke" phoneBar="brand">
              <Broken />
            </PageLayout>
          }
        >
          <Routes>
            <Route path="/" element={<TestScreen />} />
            <Route path="/cafe/:cat?" element={<CafeRoute />} />
            <Route path={CHALLENGE_PATH} element={<ChallengeScreen />} />
            <Route path="/challenges" element={<ChallengesScreen />} />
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
