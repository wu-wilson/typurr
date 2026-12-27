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

const MENU_ID = 'account-menu';

let shownAt: string | null = null;

interface AccountDropdownProps {
  buttonRef: React.RefObject<HTMLButtonElement | null>;
}

const AccountDropdown: React.FC<AccountDropdownProps> = ({ buttonRef }) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const closeMenu = useUi((state) => state.closeMenu);
  const signInAsked = useUi((state) => state.signInOpen);
  useEscape(closeMenu);

  useEffect(() => {
    const inside = (target: Element): boolean =>
      menuRef.current?.contains(target) || buttonRef.current?.contains(target) || target.closest('[data-sign-in]') !== null;
    const handlePointerDown = (event: PointerEvent): void => {
      if (event.target instanceof Element && !inside(event.target)) closeMenu();
    };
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

  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (document.activeElement?.closest('main')) buttonRef.current?.focus({ preventScroll: true });
    return () => {
      if (isFocusLost() || menu?.contains(document.activeElement)) buttonRef.current?.focus({ preventScroll: true });
    };
  }, [buttonRef]);

  useLayoutEffect(() => {
    if (signInAsked && document.activeElement?.closest('main')) buttonRef.current?.focus({ preventScroll: true });
  }, [signInAsked, buttonRef]);

  return (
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
  compact?: boolean;
}

export const AccountSlot: React.FC<AccountSlotProps> = ({ compact = false }) => {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const signedIn = usePlayer((state) => state.auth === 'signedIn');
  const profile = usePlayer((state) => state.profile);
  const opened = useUi((state) => state.menuOpen);
  const { pathname } = useLocation();
  const { openMenu, closeMenu } = useUi.getState();

  const here = `${pathname} ${compact}`;
  const menuOpen = opened && (shownAt === null || shownAt === here);
  useLayoutEffect(() => {
    if (menuOpen) shownAt = here;
    else if (!opened) shownAt = null;
  });

  const handlePress = (): void => {
    buttonRef.current?.focus({ preventScroll: true });
    if (menuOpen) closeMenu();
    else openMenu();
  };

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
    trigger = (
      <Button ref={buttonRef} variant="secondary" size="sm" data-account aria-expanded={menuOpen} aria-controls={controls} onClick={handlePress}>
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
