import React from 'react';
import { NavLink } from 'react-router';

import { Icon } from './Icon';
import { PLACES } from './NavLinks';

/**
 * A phone's tab bar: the four places at the bottom within thumb reach.
 * @returns The tab bar, each place a 20px icon over its name, the current one in ink with its icon in the accent text
 */
export const TabBar: React.FC = () => (
  <nav
    aria-label="Places"
    // `.tab-bar` keeps whatever focus or a scroll brings into view clear of it (index.css).
    className="tab-bar fixed inset-x-0 bottom-0 z-header grid grid-cols-4 border-t border-line bg-surface pb-[calc(8px+env(safe-area-inset-bottom))] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]"
  >
    {PLACES.map((place) => (
      <NavLink
        key={place.to}
        to={place.to}
        end={place.to === '/'}
        // The ring draws inside, since the tabs run to the screen's edges.
        className={({ isActive }) =>
          `flex h-[55px] flex-col items-center justify-center gap-1 text-[11px] font-medium leading-none focus-visible:outline-offset-[-4px] ${isActive ? 'text-ink' : 'text-ink-3'}`
        }
      >
        {({ isActive }) => (
          <>
            <Icon name={place.icon} size={20} className={isActive ? 'text-acc-t' : ''} />
            {place.label}
          </>
        )}
      </NavLink>
    ))}
  </nav>
);
