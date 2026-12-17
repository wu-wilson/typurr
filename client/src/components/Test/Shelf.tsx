import React, { createContext, useContext } from 'react';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useMediaQuery } from '../../hooks/useMediaQuery';

/** Whether the worn cat stands on the words card's top edge, which the shelf keeps clear of. Set by `TestColumn`. */
export const ShelfPerched = createContext(false);

/** A phone too narrow for two boxes and the worn cat's spot 16px in from each end of the card's edge (296px of it). */
export const NARROW_EDGE_QUERY = '(max-width: 335px)';

interface ShelfMessageProps {
  /** What happened or what's waiting, as the message's heading. */
  title: React.ReactNode;
  /** The line under it. */
  children?: React.ReactNode;
  /** The heading's ref, for a message that takes focus as it appears. */
  headingRef?: React.Ref<HTMLHeadingElement>;
}

/**
 * A message on the shelf: a heading in the message style (18px and centered on a phone) over a quiet line.
 * @param props - The heading, the line and the heading's ref
 * @returns The message
 */
export const ShelfMessage: React.FC<ShelfMessageProps> = ({ title, children, headingRef }) => (
  <div className="flex flex-col gap-0.5 md:gap-0">
    <h2 ref={headingRef} tabIndex={headingRef ? -1 : undefined} className="text-balance text-[18px] font-medium leading-[1.3] focus:outline-none md:text-message">
      {title}
    </h2>
    {children && <p className="text-ui text-ink-3 max-md:text-balance md:text-small">{children}</p>}
  </div>
);

interface ShelfProps {
  /** What stands on the card's top edge at the shelf's start, like the starter boxes. */
  art?: React.ReactNode;
  /** A note like caps lock's, in the message's place while the message keeps its own unseen, so it never moves the words. */
  note?: React.ReactNode;
  /** The message, usually a `ShelfMessage`. */
  children?: React.ReactNode;
  /** The step, which a note never hides: a button (a primary is `w-full md:w-auto`), then anything quiet beside it. */
  actions?: React.ReactNode;
}

/**
 * The shelf above the words card, where whatever the test has to say stands on the card's top edge.
 * @param props - The art, the note, the message and the step
 * @returns The shelf: one 76px row from desktop up, with room kept at its end for the worn cat, and on a phone the
 *   message and the step stacked over a row for the art, and for a note when there's no message
 */
export const Shelf: React.FC<ShelfProps> = ({ art, note, children, actions }) => {
  const phone = useBreakpoint() === 'phone';
  const perched = useContext(ShelfPerched);
  const narrow = useMediaQuery(NARROW_EDGE_QUERY);
  const message = children && (
    <div className="grid w-full grid-cols-[minmax(0,1fr)] max-md:place-items-center md:items-end">
      <div className={`col-start-1 row-start-1 ${note ? 'invisible' : ''}`}>{children}</div>
      {note && <div className="col-start-1 row-start-1">{note}</div>}
    </div>
  );

  // A phone's art and note stand at the row's start when the cat is there too, 8px in where the edge is narrow.
  if (phone) {
    const said = Boolean(children || actions);
    return (
      <div className="flex w-full flex-col">
        {said && (
          <div className="mb-[18px] flex flex-col items-center text-center">
            {message}
            {actions && <div className="mt-4 flex w-full flex-col items-center gap-2 text-label text-ink-3">{actions}</div>}
          </div>
        )}
        <div className={`flex min-h-[76px] items-end ${perched ? `justify-start ${narrow ? 'pl-2' : 'pl-4'}` : 'justify-center'}`}>
          {art}
          {note && !children && <div className="pb-3.5">{note}</div>}
        </div>
      </div>
    );
  }
  // The worn cat stands 32px in and reaches 144px, so the shelf's words stop 32px short of it. Where the row can't keep
  // the message 240px wide, enough for a heading on one line, the step drops under it.
  return (
    <div className={`mt-5 flex min-h-[76px] w-full items-end gap-4 pl-6 ${perched ? 'pr-[208px]' : 'pr-6'}`}>
      {art}
      <div className="flex min-w-0 flex-1 flex-wrap items-end gap-x-4 gap-y-4 pb-3.5">
        <div className="min-w-0 flex-[1_1_240px]">{message || note}</div>
        {actions && <div className="flex min-w-0 flex-wrap items-center gap-2 text-small text-ink-3">{actions}</div>}
      </div>
    </div>
  );
};
