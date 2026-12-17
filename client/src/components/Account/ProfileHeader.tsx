import React from 'react';
import { useShallow } from 'zustand/react/shallow';

import { ProfileCat } from '../common/ProfileCat';

import { usePlayer } from '../../store/player';

/**
 * Who you're signed in as: the profile picture, your name and email from Google, and how you signed in.
 * @returns The profile, the side column from desktop up and a row over the sections on a phone
 */
export const ProfileHeader: React.FC = () => {
  const { name, email, profile } = usePlayer(useShallow((state) => ({ name: state.name, email: state.email ?? '', profile: state.profile })));

  return (
    <div className="flex items-center gap-4 md:flex-col md:items-start md:gap-3">
      <ProfileCat id={profile} size="lg" />
      {/* Wrapped, never cut, since this is where people check which account they're in. */}
      <div className="flex min-w-0 flex-col">
        <p className="text-section [overflow-wrap:anywhere]">{name ?? email}</p>
        {name && <p className="text-small text-ink-3 [overflow-wrap:anywhere]">{email}</p>}
        <p className="mt-0.5 text-label text-ink-3">Signed in with Google</p>
      </div>
    </div>
  );
};
