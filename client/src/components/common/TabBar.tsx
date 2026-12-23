import React from 'react';
import { NavLink } from 'react-router';

import { Icon } from './Icon';
import { PLACES } from './NavLinks';

interface TabBarProps {
  /** The bar, whose focus a layout switch hands on. */
  ref: React.Ref<HTMLElement>;
  /** How quiet it goes, like the header, as while a test runs. */
  className: string;
}

/**
 * A phone's tab bar: the four places at the bottom within thumb reach.
 * @param props - The bar's ref, and classes for how quiet it goes
 * @returns The tab bar, each place a 20px icon over its name, the current one in ink with its icon in the accent text
 */
export const TabBar: React.FC<TabBarProps> = ({ ref, className }) => (
  <nav
    ref={ref}
    aria-label="Places"
    // `.tab-bar` keeps whatever focus or a scroll brings into view clear of it (index.css). Under an overlay, which takes
    // a classic scrollbar away, it ends where the scrollbar was, so the tabs stay put. It fades itself, since Safari
    // draws a fixed bar at full strength inside a faded parent with no height of its own. A printout leaves it out, since
    // it would cover the foot of every sheet of paper.
    className={`tab-bar fade fixed inset-x-0 bottom-0 z-header inert:right-(--scrollbar) grid grid-cols-4 border-t border-line bg-surface pb-[calc(8px+env(safe-area-inset-bottom))] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] print:hidden ${className}`}
  >
    {PLACES.map((place) => (
      <NavLink
        key={place.to}
        to={place.to}
        end={place.to === '/'}
        // The ring draws inside, since the tabs run to the screen's edges.
        className={({ isActive }) =>
          `flex h-[55px] flex-col items-center justify-center gap-1 text-[11px] font-medium leading-none focus-visible:-outline-offset-4 ${isActive ? 'text-ink' : 'text-ink-3'}`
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
