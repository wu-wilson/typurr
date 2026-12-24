import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation } from 'react-router';

import { AccountMenu } from './AccountMenu';
import { Button } from './Button';
import { Icon } from './Icon';
import { KibbleSlot } from './KibbleSlot';
import { ProfileCat } from './ProfileCat';
import { Sheet } from './Sheet';

import { useEscape } from '../../hooks/useEscape';
import { usePlayer } from '../../store/player';
import { useUi } from '../../store/ui';

import { isFocusLost } from '../../lib/focus';

/** The menu's id, for its button's `aria-controls`. */
const MENU_ID = 'account-menu';

/** Where the open menu shows, its page's path and its layout, or null while it's shut. */
let shownAt: string | null = null;

interface AccountDropdownProps {
  /** What opens it, which a click on doesn't count as a click outside, and which focus goes back to as it closes. */
  buttonRef: React.RefObject<HTMLButtonElement | null>;
}

/**
 * Desktop's account menu, under its button and lined up with the column's right edge, closed by Esc or a press outside.
 * @param props - Its button, which focus goes back to however it closes
 * @returns The dropdown
 */
const AccountDropdown: React.FC<AccountDropdownProps> = ({ buttonRef }) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const closeMenu = useUi((state) => state.closeMenu);
  const signInAsked = useUi((state) => state.signInOpen);
  useEscape(closeMenu);

  useEffect(() => {
    // A Sign in asks for what this menu already holds, so it leaves it open rather than closing it to open it anew.
    const inside = (target: Element): boolean =>
      menuRef.current?.contains(target) || buttonRef.current?.contains(target) || target.closest('[data-sign-in]') !== null;
    const handlePointerDown = (event: PointerEvent): void => {
      if (event.target instanceof Element && !inside(event.target)) closeMenu();
    };
    // Focus tabbing on into the page closes it too, once it has landed, so the menu never covers what has focus. Focus
    // elsewhere in the header, which the menu hangs below, leaves it open.
    const handleFocusIn = (event: FocusEvent): void => {
      if (event.target instanceof Element && !inside(event.target) && !event.target.closest('header')) closeMenu();
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('focusin', handleFocusIn);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('focusin', handleFocusIn);
    };
  }, [buttonRef, closeMenu]);

  // Opened from a Sign in in the page, focus comes up to its button, one Tab before Continue with Google. Closed, focus
  // in it or fallen to the page goes back there. A layout effect's cleanup runs while the menu is still on the page, so
  // it can tell where focus is. The page stays where it's scrolled, since the header is always on screen and its button
  // sits in the page's scroll padding, which a browser would scroll to clear.
  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (document.activeElement?.closest('main')) buttonRef.current?.focus({ preventScroll: true });
    return () => {
      if (isFocusLost() || menu?.contains(document.activeElement)) buttonRef.current?.focus({ preventScroll: true });
    };
  }, [buttonRef]);

  // A Sign in in the page pressed while it's open brings focus up the same way.
  useLayoutEffect(() => {
    if (signInAsked && document.activeElement?.closest('main')) buttonRef.current?.focus({ preventScroll: true });
  }, [signInAsked, buttonRef]);

  return (
    // It stays with the sticky header, so the page's scroll never reaches what a window too short for it cuts off, like
    // Sign out under a long name on a phone held sideways, and it scrolls itself there.
    <div
      ref={menuRef}
      id={MENU_ID}
      className="absolute right-0 top-[calc(100%+4px)] max-h-[calc(100dvh-var(--header-h)-8px-env(safe-area-inset-top)-env(safe-area-inset-bottom))] w-[248px] overflow-y-auto rounded bg-surface p-1.5 text-ink shadow-menu"
    >
      <AccountMenu />
    </div>
  );
};

interface AccountSlotProps {
  /** A phone's top bar: the avatar alone, and the menu as a sheet. */
  compact?: boolean;
}

/**
 * The header's right end: kibble and the profile cat, which opens the account menu, or a guest's Sign in.
 * @param props - Whether it's a phone's top bar, with the avatar alone and the menu as a sheet
 * @returns The right end of the bar
 */
export const AccountSlot: React.FC<AccountSlotProps> = ({ compact = false }) => {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const signedIn = usePlayer((state) => state.auth === 'signedIn');
  const profile = usePlayer((state) => state.profile);
  const opened = useUi((state) => state.menuOpen);
  const { pathname } = useLocation();
  const { openMenu, closeMenu, openSignIn } = useUi.getState();

  // A menu still open from another page or the other layout stays shut in this bar until the shell closes it, so it
  // never opens again as the page or the layout changes.
  const here = `${pathname} ${compact}`;
  const menuOpen = opened && (shownAt === null || shownAt === here);
  useLayoutEffect(() => {
    if (menuOpen) shownAt = here;
    else if (!opened) shownAt = null;
  });

  // Safari never focuses a pressed button, so it takes focus itself, for a phone's sheet to give back as it closes.
  const handlePress = (): void => {
    buttonRef.current?.focus({ preventScroll: true });
    if (menuOpen) closeMenu();
    else if (signedIn) openMenu();
    else openSignIn();
  };

  // The open dropdown it controls, which a phone's sheet isn't.
  const controls = menuOpen && !compact ? MENU_ID : undefined;
  let trigger: React.ReactNode;
  if (signedIn) {
    trigger = (
      <button
        ref={buttonRef}
        type="button"
        data-account
        aria-label={menuOpen ? 'Close account menu' : 'Account menu'}
        aria-expanded={menuOpen}
        aria-controls={controls}
        onClick={handlePress}
        className="tap relative flex h-11 flex-none items-center gap-1.5 rounded text-rail-ink-2 hover:text-rail-ink"
      >
        <ProfileCat id={profile} className={menuOpen ? 'shadow-[0_0_0_2px_var(--rail),0_0_0_4px_var(--acc)]' : ''} />
        {!compact && <Icon name="down" size={14} />}
      </button>
    );
  } else {
    // The same menu, with Continue with Google in it.
    trigger = (
      <Button
        ref={buttonRef}
        variant="secondary"
        size="sm"
        data-account
        data-sign-in
        aria-expanded={menuOpen}
        aria-controls={controls}
        onClick={handlePress}
      >
        Sign in
      </Button>
    );
  }

  return (
    <div className={`relative ml-auto flex flex-none items-center ${compact ? 'gap-3' : 'gap-[18px]'}`}>
      <KibbleSlot compact={compact} />
      {trigger}
      {menuOpen && !compact && <AccountDropdown buttonRef={buttonRef} />}
      {compact && (
        <Sheet open={menuOpen} onClose={closeMenu} title={signedIn ? 'Account menu' : 'Sign in'} bare>
          <AccountMenu sheet />
        </Sheet>
      )}
    </div>
  );
};
