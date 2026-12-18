import React, { useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { useParams } from 'react-router';

import { Button } from '../common/Button';
import { LiveRegion } from '../common/LiveRegion';

import { useCafeView } from '../../hooks/useCafeView';
import { useEscape } from '../../hooks/useEscape';

import { isFocusLost } from '../../lib/focus';

import { CAST_BY_ID } from '../../constants/cats';
import { SEATS } from '../../constants/economy';

/**
 * A cat's name from its id.
 * @param id - The cat's id in the cast
 * @returns Its name, or the id for one not in the cast
 */
function nameOf(id: string): string {
  return CAST_BY_ID.get(id)?.name ?? id;
}

/**
 * The bar's line: how choosing works, the limit and its fix while a cat waits, or who came and who went with Undo.
 * @param props - What Undo does
 * @returns The line
 */
const BarLine: React.FC<{ onUndo: () => void }> = ({ onUndo }) => {
  const waiting = useCafeView((state) => state.waiting);
  const swap = useCafeView((state) => state.swap);
  if (swap) {
    return (
      <>
        <b className="font-medium text-ink">
          {nameOf(swap.cameOut)} is out. {nameOf(swap.wentHome)} went home.
        </b>{' '}
        <button type="button" className="lnk tap relative" onClick={onUndo}>
          Undo
        </button>
      </>
    );
  }
  if (waiting) return <>{`The cafe fits ${SEATS}. Untick anyone and ${nameOf(waiting)} takes their spot.`}</>;
  return <>{`Tick anyone to bring them out. The cafe fits ${SEATS}.`}</>;
};

interface SelectBarProps {
  /** The cats out now, in seat order, which Done keeps unless the choice differs. */
  out: string[];
  /** Keeps the seats chosen, in order, as Done does when they changed. */
  onSeat: (catIds: string[]) => void;
}

/**
 * Choosing who's out, in place of the tabs: the live count, how it works, and Done, the screen's one filled button.
 * @param props - The cats out now, and what Done does with the seats chosen. The room changes with every tick, but
 *   nothing is kept until Done
 * @returns The bar, or nothing when not choosing
 */
export const SelectBar: React.FC<SelectBarProps> = ({ out, onSeat }) => {
  const draft = useCafeView((state) => state.draft);
  const finish = useCafeView((state) => state.finish);
  const undo = useCafeView((state) => state.undo);
  const barRef = useRef<HTMLDivElement>(null);
  const pageOpen = useParams().cat !== undefined;

  const end = (keep: boolean): void => {
    flushSync(() => {
      const chosen = finish(keep);
      if (keep && chosen && chosen.join(' ') !== out.join(' ')) onSeat(chosen);
    });
    // Focus goes back to Choose who's out, which comes back as the bar goes.
    document.querySelector<HTMLElement>('[data-choose-out]')?.focus();
  };
  // Esc leaves everything as it was.
  useEscape(() => end(false));

  // Undo takes its own line away, so focus moves to the bar first.
  const handleUndo = (): void => {
    barRef.current?.focus({ preventScroll: true });
    undo();
  };

  // Opened from a cat's page, the bar comes into view with the grid under it, and so it does as a cat's page opened
  // while choosing closes beside it, though not as that page moves between cats. It waits a microtask for the cafe's
  // place to come back first, as a cat's page closing puts it back. Back from a phone's `NotMet` the bar draws again
  // with focus already on that cat's tile, so the cafe stays where it was.
  useEffect(() => {
    queueMicrotask(() => {
      const bar = barRef.current;
      if (!bar || (document.activeElement !== bar && !isFocusLost())) return;
      bar.scrollIntoView({ block: 'nearest' });
      bar.focus({ preventScroll: true });
    });
  }, [pageOpen]);

  if (!draft) return null;

  return (
    <div
      ref={barRef}
      role="group"
      aria-label="Choose who's out"
      tabIndex={-1}
      className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-[17px] rounded border border-tint-line bg-surface py-2 pl-[18px] pr-2.5 shadow-card focus:outline-none md:flex md:flex-wrap md:gap-y-1 md:py-[7px]"
    >
      <b className="hidden whitespace-nowrap text-body font-medium md:block">Choose who's out</b>
      <span className="whitespace-nowrap font-mono text-[14px]">
        {draft.length} of {SEATS} out
      </span>
      {/* From desktop up the line and Done keep together, so a cat's page beside the bar moves them to a row of their own.
          On a phone the count and Done share the first row, 17px over the line, so Done's 44px target never meets Undo's,
          wherever the line wraps. */}
      <div className="contents md:flex md:flex-[1_1_280px] md:items-center md:gap-4">
        <LiveRegion className="col-span-2 row-start-2 min-w-0 text-small text-ink-3 md:flex-1">
          <BarLine onUndo={handleUndo} />
        </LiveRegion>
        <Button className="ml-auto" onClick={() => end(true)}>
          Done
        </Button>
      </div>
    </div>
  );
};
