import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useShallow } from 'zustand/react/shallow';

import { GoogleButton } from './GoogleButton';
import { ProfileCat } from './ProfileCat';

import { usePlayer } from '../../store/player';
import { useUi } from '../../store/ui';

interface AccountMenuProps {
  /** In a phone's sheet: 48px rows in 15px type, and no Esc hint. */
  sheet?: boolean;
}

/**
 * The account menu's contents: who's signed in, Account, Settings and Sign out, or a guest's way to sign in.
 * @param props - Whether it's in a phone's sheet, with taller rows and no Esc hint
 * @returns The menu's contents, whose links close the menu
 */
export const AccountMenu: React.FC<AccountMenuProps> = ({ sheet = false }) => {
  const { signedIn, name, email, profile, signOut } = usePlayer(
    useShallow((state) => ({ signedIn: state.auth === 'signedIn', name: state.name, email: state.email, profile: state.profile, signOut: state.signOut })),
  );
  const closeMenu = useUi((state) => state.closeMenu);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const row = `flex items-center rounded-sm px-2.5 text-left text-ink-2 hover:bg-wash hover:text-ink focus-visible:bg-wash focus-visible:text-ink focus-visible:-outline-offset-2 ${sheet ? 'h-12 text-[15px]' : 'h-[34px] text-ui pointer-coarse:h-11'}`;

  const handleSignOut = (): void => {
    closeMenu();
    void signOut();
    if (pathname !== '/') navigate('/', { replace: true });
  };

  if (!signedIn) {
    return (
      <div className="flex flex-col gap-3 p-2.5">
        <div className="flex flex-col gap-0.5">
          <p className="text-ui font-medium">Sign in to unlock cats.</p>
          <p className="text-pretty text-caption text-ink-3">Your cats and tests stick around (cats are clingy like that).</p>
        </div>
        <GoogleButton full />
        <Link to="/about" onClick={closeMenu} className="lnk tap relative self-start text-caption font-normal text-ink-3">
          Privacy and terms
        </Link>
      </div>
    );
  }
  return (
    <div className="flex flex-col">
      <div className="mb-1.5 flex items-center gap-2.5 border-b border-line-soft px-2.5 pb-3 pt-2.5">
        <ProfileCat id={profile} />
        {/* Wrapped, never cut, since the menu is where people check which account they're in. */}
        <div className="flex min-w-0 flex-col">
          <p className="wrap-break-word text-ui font-medium">{name ?? email}</p>
          {name && <p className="wrap-break-word text-caption text-ink-3">{email}</p>}
        </div>
      </div>
      <Link to="/account" onClick={closeMenu} className={row}>
        Account
      </Link>
      <Link to="/settings" onClick={closeMenu} className={row}>
        Settings
        {!sheet && <kbd className="ml-auto pointer-coarse:hidden">esc</kbd>}
      </Link>
      <div className="mx-1 my-1.5 h-px bg-line-soft" />
      <button type="button" onClick={handleSignOut} className={row}>
        Sign out
      </button>
    </div>
  );
};
