import React from 'react';
import { NavLink } from 'react-router';

import { Icon } from './Icon';
import { PLACES } from './NavLinks';

interface TabBarProps {
  ref: React.Ref<HTMLElement>;
  className: string;
}

export const TabBar: React.FC<TabBarProps> = ({ ref, className }) => (
  <nav ref={ref} aria-label="Places" className="tab-bar fixed inset-x-0 bottom-0 z-header inert:right-(--scrollbar) bg-surface print:hidden">
    <div
      className={`fade grid grid-cols-4 border-t border-line pb-[calc(8px+env(safe-area-inset-bottom))] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] ${className}`}
    >
      {PLACES.map((place) => (
        <NavLink
          key={place.to}
          to={place.to}
          end={place.to === '/'}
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
    </div>
  </nav>
);
