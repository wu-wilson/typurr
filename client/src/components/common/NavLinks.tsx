import React from 'react';
import { NavLink } from 'react-router';

import type { IconName } from './Icon';

/** The four places, in order. Type is home. */
export const PLACES: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Type', icon: 'type' },
  { to: '/cafe', label: 'Cafe', icon: 'cafe' },
  { to: '/shop', label: 'Shop', icon: 'shop' },
  { to: '/stats', label: 'Stats', icon: 'stats' },
];

/**
 * The header's places as text links, each the full bar's height.
 * @returns The navigation, the current place in the header's ink with a 2px accent underline under its label
 */
export const NavLinks: React.FC = () => (
  <nav aria-label="Places" className="-ml-3 flex gap-1 self-stretch">
    {PLACES.map((place) => (
      <NavLink
        key={place.to}
        to={place.to}
        end={place.to === '/'}
        // The ring draws inside, since the links run to the window's top.
        className={({ isActive }) =>
          `relative flex items-center px-3 text-[14px] focus-visible:-outline-offset-4 ${isActive ? 'font-medium text-rail-ink nav-line after:absolute after:inset-x-3 after:top-[calc(50%+0.5em+7px)] after:h-0.5 after:rounded-2xs after:bg-acc' : 'text-rail-ink-2 hover:text-rail-ink'}`
        }
      >
        {place.label}
      </NavLink>
    ))}
  </nav>
);
