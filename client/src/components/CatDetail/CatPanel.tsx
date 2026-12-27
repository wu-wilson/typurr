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

export const PANEL = 'sticky top-[calc(var(--header-h)+17px+env(safe-area-inset-top))] mb-3 flex max-h-[calc(100dvh-var(--header-h)-29px-env(safe-area-inset-top)-env(safe-area-inset-bottom))] flex-col overflow-y-auto rounded border border-line bg-surface shadow-card focus:no-ring';

export const CLOSE = 'absolute right-2.5 top-2.5';

function frameAfterCafeReturn(show: () => void): void {
  requestAnimationFrame(show);
}

export function useOpened(ref: React.RefObject<HTMLElement | null>, id: string): void {
  useEffect(() => {
    if (isFocusLost() || document.activeElement?.closest('main')) ref.current?.focus({ preventScroll: true });
  }, [ref]);

  useLayoutEffect(() => {
    ref.current?.scrollTo(0, 0);
    frameAfterCafeReturn(() => ref.current?.firstElementChild?.scrollIntoView({ block: 'nearest' }));
  }, [ref, id]);
}

interface CatPanelProps {
  id: string;
  order: string[];
}

export const CatPanel: React.FC<CatPanelProps> = ({ id, order }) => {
  const panelRef = useRef<HTMLElement>(null);
  const catRef = useRef<HTMLSpanElement>(null);
  const { close } = useCafeNav();
  const picture = useImageStatus(loopsOf(id).src);
  useCatNav(id, order, true);
  useEscape(close);
  useOpened(panelRef, id);

  return (
    <aside ref={panelRef} aria-label={catName(id)} tabIndex={-1} className={PANEL}>
      <CatStage id={id} outline={picture.status === 'failed'} catRef={catRef}>
        <span className={CLOSE}>
          <IconButton icon="close" label="Close" onClick={close} />
        </span>
      </CatStage>
      <div className="flex flex-col gap-3.5 px-6 py-5">
        <CatBody id={id} picture={picture.status} onRetryPicture={picture.retry} catRef={catRef} />
      </div>
    </aside>
  );
};
