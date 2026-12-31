import React, { useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useShallow } from 'zustand/react/shallow';

import { GoogleButton, useSignInLines } from './GoogleButton';
import { LiveRegion } from './LiveRegion';
import { ProfileCat } from './ProfileCat';

import { useRetryFocus } from '../../hooks/useRetryFocus';
import { usePlayer } from '../../store/player';
import { useUi } from '../../store/ui';

const GuestMenu: React.FC = () => {
  const closeMenu = useUi((state) => state.closeMenu);
  const { line, cancel } = useSignInLines(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  useRetryFocus(Boolean(cancel), buttonRef);

  return (
    <div className="flex flex-col gap-3 p-2.5">
      <div className="flex flex-col gap-0.5">
        <p className="text-ui font-medium">Sign in to unlock cats.</p>
        <p className="text-pretty text-caption text-ink-3">Your cats and tests stick around (cats are clingy like that).</p>
      </div>
      <div className="flex flex-col">
        <LiveRegion>{!cancel && line && <div className="mb-3">{line}</div>}</LiveRegion>
        <GoogleButton ref={buttonRef} className="w-full" />
        <LiveRegion>{cancel && line && <div className="mt-3">{line}</div>}</LiveRegion>
        {cancel && <div className="mt-3 flex max-md:pb-3.5 pointer-coarse:pb-3.5">{cancel}</div>}
      </div>
      <Link to="/about" onClick={closeMenu} className="lnk tap relative self-start text-caption font-normal text-ink-3">
        Privacy and terms
      </Link>
    </div>
  );
};

interface AccountMenuProps {
  sheet?: boolean;
}

export const AccountMenu: React.FC<AccountMenuProps> = ({ sheet = false }) => {
  const { signedIn, name, email, profile, yourTurn, signOut } = usePlayer(
    useShallow((state) => ({
      signedIn: state.auth === 'signedIn',
      name: state.name,
      email: state.email,
      profile: state.profile,
      yourTurn: state.challengeTurns > 0,
      signOut: state.signOut,
    })),
  );
  const closeMenu = useUi((state) => state.closeMenu);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const row = `flex items-center rounded-sm px-2.5 text-left text-ink-2 hover:bg-wash hover:text-ink focus-visible:bg-wash focus-visible:text-ink focus-visible:-outline-offset-2 ${sheet ? 'h-12 text-phone' : 'h-[34px] text-ui pointer-coarse:h-11'}`;

  const handleSignOut = (): void => {
    closeMenu();
    void signOut();
    if (pathname !== '/') navigate('/', { replace: true });
  };

  if (!signedIn) return <GuestMenu />;
  return (
    <div className="flex flex-col">
      <div className="mb-1.5 flex items-center gap-2.5 border-b border-line-soft px-2.5 pb-3 pt-2.5">
        <ProfileCat id={profile} />
        <div className="flex min-w-0 flex-col">
          <p className="wrap-break-word text-ui font-medium">{name ?? email}</p>
          {name && <p className="wrap-break-word text-caption text-ink-3">{email}</p>}
        </div>
      </div>
      <Link to="/account" onClick={closeMenu} className={row}>
        Account
      </Link>
      <Link to="/challenges" onClick={closeMenu} className={row}>
        Challenges
        {yourTurn && <span className={`ml-auto text-acc-t ${sheet ? 'text-small' : 'text-caption'}`}>Your turn</span>}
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
