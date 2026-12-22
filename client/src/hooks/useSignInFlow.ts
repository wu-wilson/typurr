import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

import { signInLanded } from './useOnboarding';
import { usePlayer } from '../store/player';
import { useUi } from '../store/ui';

import { focusMain, isFocusLost } from '../lib/focus';

/** Leads sign in through the account menu and back to the page it started from, called once from the app shell. */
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

  // Sign in lives in the account menu, so asking for it opens the menu: a dropdown on desktop, a sheet on a phone.
  useEffect(() => {
    if (!signInOpen) return;
    closeSignIn();
    if (auth === 'signedOut') openMenu();
  }, [signInOpen, auth, closeSignIn, openMenu]);

  // The store finishes a sign in by going from signing in back to idle, with the account already showing. Another
  // account, or none, can also take this one's place from another tab or as a session ends, swapping the page too. This
  // runs after the screens and the bars have placed any focus they can place better.
  useEffect(() => {
    const before = lastStatus.current;
    lastStatus.current = status;
    const swapped = lastSub.current !== sub;
    lastSub.current = sub;
    const landed = before === 'signingIn' && status === 'idle' && auth === 'signedIn';
    // The page signed in on has opened the boxes a guest asked for, if it shows them, so the ask goes.
    if (landed) signInLanded();
    // The menu was the last account's, or its sign in is done, so it closes, handing focus on to its button.
    if ((landed || swapped) && useUi.getState().menuOpen) {
      closeMenu();
      return;
    }
    // Focus that fell as the account changed, or with Cancel as the wait on Google's window ended, goes to the page's
    // `main`. A page still on its way, as signing out sends one, places focus itself as it shows.
    const waited = before === 'waiting' && status !== 'waiting';
    if ((landed || swapped || waited) && window.location.pathname === pathname && isFocusLost()) focusMain();
  }, [status, auth, sub, pathname, closeMenu]);

  // A sign in that didn't finish clears as the menu closes, so a sign in page never shows one tried elsewhere.
  useEffect(() => {
    const wasOpen = lastMenuOpen.current;
    lastMenuOpen.current = menuOpen;
    if (wasOpen && !menuOpen && status === 'failed') cancelSignIn();
  }, [menuOpen, status, cancelSignIn]);

  // A new page lets go of a guest's ask for the boxes, and clears a sign in that didn't finish.
  useEffect(() => {
    signInLanded();
    if (usePlayer.getState().signInStatus === 'failed') cancelSignIn();
  }, [pathname, cancelSignIn]);
}
