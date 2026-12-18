import React, { useEffect, useRef } from 'react';

import { CatBody } from './CatBody';
import { CatStage } from './CatStage';
import { IconButton } from '../common/IconButton';

import { useCafeNav } from '../../hooks/useCafeNav';
import { useCatNav } from '../../hooks/useCatNav';
import { useEscape } from '../../hooks/useEscape';
import { useImageStatus } from '../../hooks/useImageStatus';
import { middleOf } from '../../hooks/useLookWipe';
import { useWear } from '../../hooks/useWear';

import { art } from '../../lib/art';

import { CAST_BY_ID } from '../../constants/cats';

/** A cat's page or `NotMet` beside the desktop cafe grid, in the room it leaves: pinned 16px under the header's hairline and above the foot. */
export const PANEL = 'sticky top-[calc(var(--header-h)+17px+env(safe-area-inset-top))] mb-4 flex max-h-[calc(100dvh-var(--header-h)-33px-env(safe-area-inset-top))] flex-col overflow-y-auto rounded border border-line bg-surface shadow-card focus:outline-none';

/** Where Close sits, at the stage's top right. */
export const CLOSE = 'absolute right-2.5 top-2.5';

interface CatPanelProps {
  id: string;
  /** Every met cat in the cafe grid's order, which the arrow keys follow. */
  order: string[];
}

/**
 * A cat's page from desktop up, as a panel rather than a modal, so the cafe grid stays in reach beside it.
 * @param props - The cat, and the grid's order, which the arrow keys follow
 * @returns The panel, which Esc or Close closes back to the cafe with focus on what opened it
 */
export const CatPanel: React.FC<CatPanelProps> = ({ id, order }) => {
  const panelRef = useRef<HTMLElement>(null);
  const catRef = useRef<HTMLSpanElement>(null);
  const { close } = useCafeNav();
  const picture = useImageStatus(art(`cats/loops/${id}.png`));
  const wear = useWear();
  const name = CAST_BY_ID.get(id)?.name ?? id;
  useCatNav(id, order, true);
  useEscape(() => close(id));

  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <aside ref={panelRef} aria-label={name} tabIndex={-1} className={PANEL}>
      <CatStage id={id} outline={picture.status === 'failed'} catRef={catRef}>
        <span className={CLOSE}>
          <IconButton icon="close" label="Close" onClick={() => close(id)} />
        </span>
      </CatStage>
      <div className="flex flex-col gap-3.5 px-6 py-5">
        <CatBody id={id} picture={picture.status} onRetryPicture={picture.retry} onWear={() => wear(id, middleOf(catRef.current))} />
      </div>
    </aside>
  );
};
