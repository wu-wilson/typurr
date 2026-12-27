import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

import { forgetMeetOnLanding } from './useOnboarding';
import { usePlayer } from '../store/player';
import { useUi } from '../store/ui';

import { focusMain, isFocusLost } from '../lib/focus';

export function useSignInFlow(): void {
  const signInOpen = useUi((state) => state.signInOpen);
  const menuOpen = useUi((state) => state.menuOpen);
  const { closeSignIn, openMenu, closeMenu } = useUi.getState();
  const auth = usePlayer((state) => state.auth);
  const status = usePlayer((state) => state.signInStatus);
  const sub = usePlayer((state) => state.sub);
  const cancelSignIn = usePlayer((state) => state.cancelSignIn);
  const { pathname } = useLocation();
  const lastStatus = useRef(status);
  const lastSub = useRef(sub);
  const lastMenuOpen = useRef(menuOpen);

  useEffect(() => {
    if (!signInOpen) return;
    closeSignIn();
    if (auth === 'signedOut') openMenu();
  }, [signInOpen, auth, closeSignIn, openMenu]);

  useEffect(() => {
    const before = lastStatus.current;
    lastStatus.current = status;
    const accountSwapped = lastSub.current !== sub;
    lastSub.current = sub;
    const landed = before === 'signingIn' && status === 'idle' && auth === 'signedIn';
    if (landed) forgetMeetOnLanding();
    if ((landed || accountSwapped) && useUi.getState().menuOpen) {
      closeMenu();
      return;
    }
    const stoppedWaiting = before === 'waiting' && status !== 'waiting';
    if ((landed || accountSwapped || stoppedWaiting) && isFocusLost()) focusMain();
  }, [status, auth, sub, closeMenu]);

  useEffect(() => {
    const wasOpen = lastMenuOpen.current;
    lastMenuOpen.current = menuOpen;
    if (wasOpen && !menuOpen && status === 'failed') cancelSignIn();
  }, [menuOpen, status, cancelSignIn]);

  useEffect(() => {
    forgetMeetOnLanding();
    if (usePlayer.getState().signInStatus === 'failed') cancelSignIn();
  }, [pathname, cancelSignIn]);
}
