import React from 'react';
import { Link } from 'react-router';

import { PLACES } from './places';

import { useCurrentPlace } from '../../hooks/useCurrentPlace';

const CURRENT =
  'font-medium text-rail-ink nav-line after:absolute after:inset-x-3 after:top-[calc(50%+0.5em+7px)] after:h-0.5 after:rounded-2xs after:bg-acc';

export const NavLinks: React.FC = () => {
  const current = useCurrentPlace();

  return (
    <nav aria-label="Places" className="ml-6 flex gap-1 self-stretch">
      {PLACES.map(({ to, label }) => (
        <Link
          key={to}
          to={to}
          aria-current={to === current ? 'page' : undefined}
          className={`relative flex items-center px-3 focus-visible:-outline-offset-4 ${to === current ? CURRENT : 'text-rail-ink-2 hover:text-rail-ink'}`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
};
