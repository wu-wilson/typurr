import React from 'react';
import { useShallow } from 'zustand/react/shallow';

import { ProfileCat } from '../common/ProfileCat';

import { usePlayer } from '../../store/player';

export const ProfileHeader: React.FC = () => {
  const { name, email, profile } = usePlayer(useShallow((state) => ({ name: state.name, email: state.email, profile: state.profile })));

  return (
    <div className="flex items-center gap-4 md:flex-col md:items-start md:gap-3">
      <ProfileCat id={profile} size="lg" />
      <div className="flex min-w-0 flex-col">
        <p className="text-section wrap-anywhere">{name ?? email}</p>
        {name && <p className="text-small text-ink-3 wrap-anywhere">{email}</p>}
        <p className="mt-0.5 text-label text-ink-3">Signed in with Google</p>
      </div>
    </div>
  );
};
