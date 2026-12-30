import React from 'react';
import { flushSync } from 'react-dom';

import { CatTile, UnmetTile } from './CatTile';
import { GRID } from './grid';
import { CatStand } from '../common/CatPerch';
import { LiveRegion } from '../common/LiveRegion';
import { Silhouette } from '../common/Silhouette';

import { useCafeView } from '../../hooks/useCafeView';

import { CAST } from '../../constants/cats';
import { FIREFOX } from '../../constants/config';

import type { TileMode } from './CatTile';
import type { CafeTile } from '../../hooks/useCafeGrid';
import type { CafeFilter } from '../../hooks/useCafeView';

const FILTER_WORDS: Record<CafeFilter, string> = { all: '', out: 'out ', notMet: 'left to unlock ' };

const FILTER_EMPTY: Partial<Record<CafeFilter, { title: string; line: string }>> = {
  out: { title: "The cafe's quiet.", line: "Everyone's napping at home until you choose who's out." },
  notMet: { title: `You've unlocked all ${CAST.length}.`, line: 'Every cat is already in your cafe.' },
};

const NoResults: React.FC = () => {
  const search = useCafeView((state) => state.search);
  const filter = useCafeView((state) => state.filter);
  const showAll = useCafeView((state) => state.showAll);

  const handleShowAll = (): void => {
    flushSync(showAll);
    document.querySelector<HTMLElement>('[data-cat]')?.focus();
  };

  return (
    <div className="flex max-w-[720px] flex-col items-start gap-1">
      <CatStand width={52} unmet className="mb-3">
        <Silhouette />
      </CatStand>
      <p className="text-message wrap-anywhere">
        Nobody {FILTER_WORDS[filter]}matches {search.trim()}.
      </p>
      <p className="text-small text-ink-3">(Sasu only answers to chicken.)</p>
      <button type="button" className="lnk tap relative mt-2 text-ui" onClick={handleShowAll}>
        Look through all cats
      </button>
    </div>
  );
};

interface CafeGridProps {
  tiles: CafeTile[];
  mode: TileMode;
  out: string[];
  selected: string | null;
  onOpen: (id: string) => void;
  onToggle: (id: string) => void;
  onOpenUnmet: (id: string) => void;
}

export const CafeGrid: React.FC<CafeGridProps> = ({ tiles, mode, out, selected, onOpen, onToggle, onOpenUnmet }) => {
  const search = useCafeView((state) => state.search);
  const filter = useCafeView((state) => state.filter);
  const waiting = useCafeView((state) => state.waiting);
  const filterLine = FILTER_EMPTY[filter];
  let empty: React.ReactNode = null;
  if (tiles.length === 0 && search.trim()) empty = <NoResults />;
  else if (tiles.length === 0 && filterLine) {
    empty = (
      <div className="flex flex-col gap-1">
        <p className="text-message">{filterLine.title}</p>
        <p className="text-pretty text-small text-ink-3">{filterLine.line}</p>
      </div>
    );
  }

  const handleFocus = (event: React.FocusEvent): void => {
    if (FIREFOX && event.target.matches(':focus-visible')) event.target.scrollIntoView({ block: 'nearest' });
  };

  return (
    <>
      <LiveRegion>{empty}</LiveRegion>
      {!empty && (
        <div className={`${GRID} ${mode === 'select' ? '*:scroll-mt-24' : ''}`} onFocus={handleFocus}>
          {tiles.map((tile) => {
            if (tile.kind === 'unmet') return <UnmetTile key={tile.id} id={tile.id} selected={tile.id === selected} onOpen={onOpenUnmet} />;
            const isOut = out.includes(tile.id);
            return (
              <CatTile
                key={tile.id}
                id={tile.id}
                mode={mode}
                out={isOut}
                selected={tile.id === selected}
                waiting={tile.id === waiting}
                dimmed={waiting !== null && !isOut && tile.id !== waiting}
                onOpen={onOpen}
                onToggle={onToggle}
              />
            );
          })}
        </div>
      )}
    </>
  );
};
