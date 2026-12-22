import React, { useEffect, useLayoutEffect, useRef } from 'react';

import { CatBody } from './CatBody';
import { CatStage } from './CatStage';
import { loopsOf } from '../common/catMoves';
import { IconButton } from '../common/IconButton';

import { useCafeNav } from '../../hooks/useCafeNav';
import { useCatNav } from '../../hooks/useCatNav';
import { useEscape } from '../../hooks/useEscape';
import { useImageStatus } from '../../hooks/useImageStatus';

import { isFocusLost } from '../../lib/focus';

import { catName } from '../../constants/cats';

// Its foot keeps 12px, so most cats' pages fit a 686px tall window whole. One a pixel or two too tall would take the
// first scroll over it, and the page would stay put.
/** A cat's page or `NotMet` beside the desktop cafe grid, in the room it leaves: pinned 16px under the header's hairline and 12px above the foot. */
export const PANEL = 'sticky top-[calc(var(--header-h)+17px+env(safe-area-inset-top))] mb-3 flex max-h-[calc(100dvh-var(--header-h)-29px-env(safe-area-inset-top)-env(safe-area-inset-bottom))] flex-col overflow-y-auto rounded border border-line bg-surface shadow-card focus:no-ring';

/** Where Close sits, at the stage's top right. */
export const CLOSE = 'absolute right-2.5 top-2.5';

/**
 * Opens a cat's page or `NotMet`: in view and focused, from what opened it or the page, and at its top for each cat.
 * @param ref - The page or panel, which a layout switch draws anew while its bars hand focus to their own control
 * @param id - The cat
 */
export function useOpened(ref: React.RefObject<HTMLElement | null>, id: string): void {
  // Never from the header or the tab bar.
  useEffect(() => {
    if (isFocusLost() || document.activeElement?.closest('main')) ref.current?.focus({ preventScroll: true });
  }, [ref]);

  // The panel stays as it goes from cat to cat, scrolled down where a short window scrolls it. It starts under the room,
  // past the end of a window as short as a phone held sideways, so its stage comes into view, a frame later, once the
  // cafe's place is back (`useCafeReturn`).
  useLayoutEffect(() => {
    ref.current?.scrollTo(0, 0);
    requestAnimationFrame(() => ref.current?.firstElementChild?.scrollIntoView({ block: 'nearest' }));
  }, [ref, id]);
}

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
  const picture = useImageStatus(loopsOf(id).src);
  useCatNav(id, order, true);
  useEscape(() => close(id));
  useOpened(panelRef, id);

  return (
    <aside ref={panelRef} aria-label={catName(id)} tabIndex={-1} className={PANEL}>
      <CatStage id={id} outline={picture.status === 'failed'} catRef={catRef}>
        <span className={CLOSE}>
          <IconButton icon="close" label="Close" onClick={() => close(id)} />
        </span>
      </CatStage>
      <div className="flex flex-col gap-3.5 px-6 py-5">
        <CatBody id={id} picture={picture.status} onRetryPicture={picture.retry} catRef={catRef} />
      </div>
    </aside>
  );
};
