import React from 'react';
import { NavLink } from 'react-router';

import type { IconName } from './Icon';

export const PLACES: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Type', icon: 'type' },
  { to: '/cafe', label: 'Cafe', icon: 'cafe' },
  { to: '/shop', label: 'Shop', icon: 'shop' },
  { to: '/stats', label: 'Stats', icon: 'stats' },
];

export const NavLinks: React.FC = () => (
  <nav aria-label="Places" className="ml-6 flex gap-1 self-stretch">
    {PLACES.map((place) => (
      <NavLink
        key={place.to}
        to={place.to}
        end={place.to === '/'}
        className={({ isActive }) =>
          `relative flex items-center px-3 text-[14px] focus-visible:-outline-offset-4 ${isActive ? 'font-medium text-rail-ink nav-line after:absolute after:inset-x-3 after:top-[calc(50%+0.5em+7px)] after:h-0.5 after:rounded-2xs after:bg-acc' : 'text-rail-ink-2 hover:text-rail-ink'}`
        }
      >
        {place.label}
      </NavLink>
    ))}
  </nav>
);
