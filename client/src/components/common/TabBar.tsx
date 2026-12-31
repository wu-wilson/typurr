import React from 'react';
import { Link } from 'react-router';

import { Icon } from './Icon';
import { PLACES } from './places';

import { useCurrentPlace } from '../../hooks/useCurrentPlace';

interface TabBarProps {
  ref: React.Ref<HTMLElement>;
  className: string;
}

export const TabBar: React.FC<TabBarProps> = ({ ref, className }) => {
  const current = useCurrentPlace();

  return (
    <nav ref={ref} aria-label="Places" className="tab-bar fixed inset-x-0 bottom-0 z-header inert:right-(--scrollbar) bg-surface print:hidden">
      <div
        className={`fade grid grid-cols-4 border-t border-line pb-[calc(8px+env(safe-area-inset-bottom))] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] ${className}`}
      >
        {PLACES.map(({ to, label, icon }) => (
          <Link
            key={to}
            to={to}
            aria-current={to === current ? 'page' : undefined}
            className={`flex h-[55px] flex-col items-center justify-center gap-1 text-[11px] font-medium leading-none focus-visible:-outline-offset-4 ${to === current ? 'text-ink' : 'text-ink-3'}`}
          >
            <Icon name={icon} size={20} className={to === current ? 'text-acc-t' : ''} />
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
};
