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
  useEscape(() => end(false));

  const handleUndo = (): void => {
    barRef.current?.focus({ preventScroll: true });
    undo();
  };

  useEffect(() => {
    queueMicrotask(() => {
      const bar = barRef.current;
      if (!bar || (document.activeElement !== bar && !isFocusLost())) return;
      bar.scrollIntoView({ block: 'nearest' });
      bar.focus({ preventScroll: true });
    });
  }, [pageOpen]);

  return (
    <div className="sticky top-[calc(var(--pbar-h)+env(safe-area-inset-top))] z-perch -mx-1 -mt-[5px] bg-surface px-1 pt-[9px] md:top-[calc(var(--header-h)+env(safe-area-inset-top))] md:-mt-[17px] md:pt-[17px]">
      <div
        ref={barRef}
        role="group"
        aria-label="Choose who's out"
        tabIndex={-1}
        className="flex items-center gap-3 rounded border border-tint-line bg-surface py-[7px] pl-[18px] pr-2.5 shadow-card focus:no-ring"
      >
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4">
          <b className="hidden whitespace-nowrap text-body font-medium md:block">Choose who's out</b>
          <span className="font-mono">
            {draft.length} of {SEATS} out
          </span>
          <div className="flex min-h-[2lh] flex-[1_1_360px] items-center text-small text-ink-3">
            <LiveRegion className="text-pretty">
              <BarLine onUndo={handleUndo} />
            </LiveRegion>
          </div>
        </div>
        <Button onClick={() => end(true)}>Done</Button>
      </div>
    </div>
  );
};
