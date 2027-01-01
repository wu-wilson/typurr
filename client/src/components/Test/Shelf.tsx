import React from 'react';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { usePlayer } from '../../store/player';

export const NARROW_EDGE_QUERY = '(max-width: 335px)';
const CLEAR_OF_CAT = 'pr-[208px]';

interface ShelfMessageProps {
  title: React.ReactNode;
  children: React.ReactNode;
  headingRef?: React.Ref<HTMLHeadingElement>;
}

export const ShelfMessage: React.FC<ShelfMessageProps> = ({ title, children, headingRef }) => (
  <div className="flex flex-col gap-0.5 md:gap-0">
    <h2 ref={headingRef} tabIndex={headingRef ? -1 : undefined} className="text-balance text-[18px]/[1.3] font-medium focus:no-ring md:text-message">
      {title}
    </h2>
    <p className="text-ui text-ink-3 max-md:text-balance md:text-small">{children}</p>
  </div>
);

interface ShelfProps {
  art?: React.ReactNode;
  artAtStart?: boolean;
  note?: React.ReactNode;
  children?: React.ReactNode;
  actions?: React.ReactNode;
}

export const Shelf: React.FC<ShelfProps> = ({ art, artAtStart = false, note, children, actions }) => {
  const phone = useBreakpoint() === 'phone';
  const catPerched = usePlayer((state) => state.worn !== null);
  const narrow = useMediaQuery(NARROW_EDGE_QUERY);
  const message = children && (
    <div className="grid w-full grid-cols-[minmax(0,1fr)] max-md:place-items-center md:items-end">
      <div className={`col-start-1 row-start-1 ${note ? 'invisible' : ''}`}>{children}</div>
      {note && <div className="col-start-1 row-start-1">{note}</div>}
    </div>
  );

  if (phone) {
    return (
      <div className="flex w-full flex-col">
        {message && (
          <div className="mb-[18px] flex flex-col items-center text-center">
            {message}
            {actions && <div className="mt-4 flex w-full flex-col items-center gap-2 text-label text-ink-3">{actions}</div>}
          </div>
        )}
        <div className={`flex min-h-[76px] items-end ${catPerched || artAtStart ? `justify-start ${narrow ? 'pl-2' : 'pl-4'}` : 'justify-center'}`}>
          {art}
          {note && !message && <div className="pb-3.5">{note}</div>}
        </div>
      </div>
    );
  }
  return (
    <div className={`mt-5 flex min-h-[76px] w-full items-end gap-4 pl-6 ${catPerched ? CLEAR_OF_CAT : 'pr-6'}`}>
      {art}
      <div className="flex min-w-0 flex-1 flex-wrap items-end gap-4 pb-3.5">
        <div className="min-w-0 flex-[1_1_240px]">{message || note}</div>
        {actions && <div className="flex min-w-0 flex-wrap items-center gap-2 text-small text-ink-3">{actions}</div>}
      </div>
    </div>
  );
};
