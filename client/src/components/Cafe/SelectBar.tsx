import React, { useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { useParams } from 'react-router';

import { Button } from '../common/Button';
import { LiveRegion } from '../common/LiveRegion';

import { useCafeView } from '../../hooks/useCafeView';
import { useEscape } from '../../hooks/useEscape';

import { isFocusLost } from '../../lib/focus';

import { catName } from '../../constants/cats';
import { SEATS } from '../../constants/economy';

const BarLine: React.FC<{ onUndo: () => void }> = ({ onUndo }) => {
  const waiting = useCafeView((state) => state.waiting);
  const swap = useCafeView((state) => state.swap);
  if (swap) {
    return (
      <>
        <b className="font-medium text-ink">
          {catName(swap.cameOut)} is out. {catName(swap.wentHome)} went home.
        </b>{' '}
        <button type="button" className="lnk tap relative" onClick={onUndo}>
          Undo
        </button>
      </>
    );
  }
  if (waiting) return <>{`The cafe fits ${SEATS}. Untick anyone and ${catName(waiting)} takes their spot.`}</>;
  return <>{`Tick anyone to bring them out. The cafe fits ${SEATS}.`}</>;
};

function afterCafeReturn(show: () => void): void {
  queueMicrotask(show);
}

interface SelectBarProps {
  draft: string[];
  out: string[];
  onSeat: (catIds: string[]) => void;
}

export const SelectBar: React.FC<SelectBarProps> = ({ draft, out, onSeat }) => {
  const finish = useCafeView((state) => state.finish);
  const undo = useCafeView((state) => state.undo);
  const barRef = useRef<HTMLDivElement>(null);
  const pageOpen = useParams().cat !== undefined;

  const end = (keep: boolean): void => {
    flushSync(() => {
      const chosen = finish(keep);
      if (keep && chosen && chosen.join(' ') !== out.join(' ')) onSeat(chosen);
    });
    document.querySelector<HTMLElement>('[data-choose-out]')?.focus();
  };
  const handleDone = (): void => end(true);
  const handleCancel = (): void => end(false);
  useEscape(handleCancel);

  const handleUndo = (): void => {
    barRef.current?.focus({ preventScroll: true });
    undo();
  };

  useEffect(() => {
    afterCafeReturn(() => {
      const bar = barRef.current;
      if (!bar || (document.activeElement !== bar && !isFocusLost())) return;
      bar.scrollIntoView({ block: 'nearest' });
      bar.focus({ preventScroll: true });
    });
  }, [pageOpen]);

  return (
    <div
      ref={barRef}
      role="group"
      aria-label="Choose who's out"
      tabIndex={-1}
      className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-[17px] rounded border border-tint-line bg-surface py-2 pl-[18px] pr-2.5 shadow-card focus:no-ring md:flex md:flex-wrap md:gap-y-1 md:py-[7px]"
    >
      <b className="hidden whitespace-nowrap text-body font-medium md:block">Choose who's out</b>
      <span className="font-mono text-[14px]">
        {draft.length} of {SEATS} out
      </span>
      <div className="contents md:flex md:flex-[1_1_280px] md:items-center md:gap-4">
        <LiveRegion className="col-span-2 row-start-2 min-w-0 text-small text-ink-3 md:flex-1">
          <BarLine onUndo={handleUndo} />
        </LiveRegion>
        <Button className="ml-auto" onClick={handleDone}>
          Done
        </Button>
      </div>
    </div>
  );
};
