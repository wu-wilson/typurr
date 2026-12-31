import React from 'react';

import { ProfileCat } from '../common/ProfileCat';
import { Silhouette } from '../common/Silhouette';

interface ChallengeRowProps {
  catId: string | null;
  title: React.ReactNode;
  line: React.ReactNode;
  children?: React.ReactNode;
}

export const ChallengeRow: React.FC<ChallengeRowProps> = ({ catId, title, line, children }) => (
  <li className="flex items-center gap-3 border-b border-line-soft py-3">
    {catId ? (
      <ProfileCat id={catId} />
    ) : (
      <span aria-hidden="true" className="grid h-[34px] w-[34px] flex-none place-items-center overflow-hidden rounded bg-wash">
        <Silhouette scale={1} />
      </span>
    )}
    <div className="min-w-0 flex-1">
      <b className="block text-body font-medium">{title}</b>
      <div className="text-pretty text-label text-ink-3">{line}</div>
    </div>
    {children}
  </li>
);
