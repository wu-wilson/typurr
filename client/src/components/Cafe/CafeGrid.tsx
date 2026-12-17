import React from 'react';
import { flushSync } from 'react-dom';

import { CatTile, UnmetTile } from './CatTile';
import { CatStand } from '../common/CatPerch';
import { LiveRegion } from '../common/LiveRegion';
import { Silhouette } from '../common/Silhouette';

import { useCafeView } from '../../hooks/useCafeView';

import { CAST } from '../../constants/cats';

import type { TileMode } from './CatTile';
import type { CafeTile } from '../../hooks/useCafeGrid';
import type { CafeFilter } from '../../hooks/useCafeView';

/** The grid's columns: 3 on a phone, and from desktop up as many 103px tiles as fit with 10px gaps, at most 10. */
export const GRID = 'grid grid-cols-3 gap-2.5 md:grid-cols-[repeat(auto-fill,minmax(max(103px,calc((100%_-_90px)/10)),1fr))]';

/** How the no results line names each filter, like Nobody out matches tuna. All needs no words. */
const FILTER_WORDS: Record<CafeFilter, string> = { all: '', out: 'out ', notMet: 'left to unlock ' };

/** What a filter with nobody in it says in place of the grid, Locked's as the shop says it. All always has everyone. */
const FILTER_EMPTY: Partial<Record<CafeFilter, { title: string; line: string }>> = {
  out: { title: "The cafe's quiet.", line: "Everyone's napping at home until you choose who's out." },
  notMet: { title: `You've unlocked all ${CAST.length}.`, line: 'Every cat is already in your cafe.' },
};

/**
 * A search that found nobody: what was searched and in which filter, the likeliest fix, and a little personality.
 * @returns The line, with Look through all cats
 */
const NoResults: React.FC = () => {
  const search = useCafeView((state) => state.search);
  const filter = useCafeView((state) => state.filter);
  const showAll = useCafeView((state) => state.showAll);

  // The line goes as every cat comes back, so focus moves to the first of them.
  const handleShowAll = (): void => {
    flushSync(showAll);
    document.querySelector<HTMLElement>('[data-cat]')?.focus();
  };

  return (
    <div className="flex max-w-[720px] flex-col items-start gap-1">
      <CatStand width={52} unmet className="mb-3">
        <Silhouette />
      </CatStand>
      <p className="text-message">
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
  /** The cats out, or ticked while choosing. */
  out: string[];
  /** The tile whose page or `NotMet` is open beside the grid, or null. */
  selected: string | null;
  onOpen: (id: string) => void;
  onToggle: (id: string) => void;
  /** Opens `NotMet` for a cat not met yet. */
  onOpenUnmet: (id: string) => void;
}

/**
 * The cafe's grid of tiles: the cats unlocked, out cats first, then each locked cat by name over its silhouette.
 * @param props - The tiles, how they work, who's out (while choosing, a cat waiting for a seat is ringed and the cats at
 *   home fade), the tile open beside it, and the handlers
 * @returns The grid, or in its place what a search found nothing for or that a filter has nobody in it
 */
export const CafeGrid: React.FC<CafeGridProps> = ({ tiles, mode, out, selected, onOpen, onToggle, onOpenUnmet }) => {
  const search = useCafeView((state) => state.search);
  const filter = useCafeView((state) => state.filter);
  const waiting = useCafeView((state) => state.waiting);
  // Choosing shows every tile, so an empty grid with nothing searched is Out with nobody out or Locked with every cat
  // unlocked.
  const filterLine = FILTER_EMPTY[filter];
  let empty: React.ReactNode = null;
  if (tiles.length === 0 && search.trim()) empty = <NoResults />;
  else if (tiles.length === 0 && filterLine) {
    empty = (
      <div className="flex flex-col gap-1">
        <p className="text-message">{filterLine.title}</p>
        <p className="text-small text-ink-3">{filterLine.line}</p>
      </div>
    );
  }

  return (
    <>
      {/* A region that stays put, so what takes the grid's place is said aloud. */}
      <LiveRegion>{empty}</LiveRegion>
      {!empty && (
        <div className={GRID}>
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
